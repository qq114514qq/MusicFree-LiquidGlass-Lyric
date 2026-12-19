/**
 * 逐字扫光时钟：把 500ms 一次的进度上报，插值成逐帧平滑的播放位置
 *
 * 借鉴 LyricKt 的「组件在两次上报之间自走内部时钟」思路——原生端用 Choreographer，
 * RN 端用 Reanimated shared value + withTiming：上报到达时朝目标线性推进一个上报周期，
 * 于是两次上报之间字色仍然连续扫过，而不是每 500ms 跳一格。
 *
 * 返回的位置已扣除歌词有效偏移，与 LRC 行时间戳同一坐标系，单位秒。
 */
import { useEffect } from 'react';
import {
    cancelAnimation,
    Easing,
    useSharedValue,
    withTiming,
    type SharedValue,
} from 'react-native-reanimated';

import { player } from '@/core/player';

/** 上报间隔（秒）：withTiming 时长取这个值，恰好在下一次上报时到位 */
const TICK_SECONDS = 0.5;
/** 超过这个跳变视为 seek / 切歌，直接落位不做滑动过渡 */
const SEEK_JUMP_SECONDS = 2;

export function useLyricClock(offset: number): SharedValue<number> {
    // 初值取当前进度快照，避免首帧停在 0 导致第一行提前扫完
    const clock = useSharedValue(player.getProgress().position - offset);

    useEffect(() => {
        // offset 变化时立即纠正，不等下一次上报
        cancelAnimation(clock);
        clock.value = player.getProgress().position - offset;
        return player.subscribeProgress(progress => {
            const target = progress.position - offset;
            // 大跳变（seek / 切歌 / 缓冲后重定位）直接落位，小步才插值
            if (Math.abs(target - clock.value) > SEEK_JUMP_SECONDS) {
                cancelAnimation(clock);
                clock.value = target;
            } else {
                clock.value = withTiming(target, {
                    duration: TICK_SECONDS * 1000,
                    easing: Easing.linear,
                });
            }
        });
    }, [clock, offset]);

    return clock;
}
