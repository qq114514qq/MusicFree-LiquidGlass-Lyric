/**
 * 逐字扫光歌词行：借鉴 LyricKt / AMLL 的逐字高亮，在 RN 层自研实现
 *
 * 行文本按字切分，每个字按「行内进度 × 字序」插值出颜色与轻微放大，
 * 形成从左到右的扫光；焦点行随播放推进连续过渡。行级时间来自 LRC，
 * 逐字时间按字序均分（MusicFree 的歌词数据没有逐字时间戳，这是等价降级）。
 */
import { memo, useMemo } from 'react';
import {
    StyleSheet,
    View,
    type LayoutChangeEvent,
    type StyleProp,
    type TextStyle,
} from 'react-native';
import Animated, {
    interpolate,
    interpolateColor,
    useAnimatedStyle,
    type SharedValue,
} from 'react-native-reanimated';

import { fontWeight, space } from '@/design';

/** 当前行放大幅度，与 LyricView 原逻辑一致 */
const ACTIVE_LINE_SCALE = 1.05;

interface SweptLyricLineProps {
    /** 行文本 */
    text: string;
    /** 译文，与原文同屏展示 */
    translation?: string;
    showTranslation: boolean;
    /** 行起点 / 终点（秒，已扣偏移，与时钟同坐标系） */
    begin: number;
    end: number;
    /** 平滑播放时钟（来自 useLyricClock） */
    clock: SharedValue<number>;
    /** 是否为焦点行：焦点行才逐字扫光，其余静态 */
    active: boolean;
    dimColor: string;
    activeColor: string;
    sizeStyle: { fontSize: number; lineHeight: number };
    onLayout: (index: number, y: number, height: number) => void;
    index: number;
}

/** 单个字：颜色随扫光进度在 dim→active 间插值，末尾轻微放大 */
const SweptChar = memo(function SweptCharBase({
    char,
    charStart,
    charEnd,
    clock,
    dimColor,
    activeColor,
    sizeStyle,
}: {
    char: string;
    charStart: number;
    charEnd: number;
    clock: SharedValue<number>;
    dimColor: string;
    activeColor: string;
    sizeStyle: StyleProp<TextStyle>;
}) {
    const style = useAnimatedStyle(() => {
        // 行内进度：0=行首 1=行尾；按字序映射成这一字的扫光区间
        const fill = interpolate(
            clock.value,
            [charStart, charEnd],
            [0, 1],
            'clamp',
        );
        return {
            color: interpolateColor(fill, [0, 1], [dimColor, activeColor]),
            // 扫过的字带柔光，唱到的地方像被点亮；光晕强度随扫光进度增长
            textShadowColor: activeColor,
            textShadowOffset: { width: 0, height: 0 },
            textShadowRadius: interpolate(fill, [0, 1], [0, 18]),
            opacity: interpolate(fill, [0, 1], [0.55, 1]),
            // 扫到的字轻微放大，模拟 LyricKt 的强调；未扫到保持原尺寸
            transform: [{ scale: interpolate(fill, [0, 1], [1, ACTIVE_LINE_SCALE]) }],
        };
    });
    return (
        <Animated.Text allowFontScaling={false} style={[sizeStyle, styles.char, style]}>
            {char}
        </Animated.Text>
    );
});

/**
 * 逐字扫光行：焦点行按字渲染并扫光；非焦点行整行静态渲染（省开销）。
 * 空行、纯文本（无时间轴）走静态分支，与 MusicFree 原降级行为一致。
 */
export const SweptLyricLine = memo(function SweptLyricLineBase({
    text,
    translation,
    showTranslation,
    begin,
    end,
    clock,
    active,
    dimColor,
    activeColor,
    sizeStyle,
    onLayout,
    index,
}: SweptLyricLineProps) {
    // 按 Unicode 码点切分，emoji / 组合字符不会被劈开
    const chars = useMemo(() => Array.from(text), [text]);
    const timed = active && end > begin;
    const span = end - begin;
    const perChar = timed ? span / Math.max(chars.length, 1) : 0;

    const handleLayout = (e: LayoutChangeEvent) => {
        const { y, height } = e.nativeEvent.layout;
        onLayout(index, y, height);
    };

    const content =
        showTranslation && translation ? `${text}\n${translation}` : text;

    return (
        <View onLayout={handleLayout} style={styles.line}>
            {timed ? (
                <View style={styles.chars}>
                    {chars.map((char, i) => (
                        <SweptChar
                            key={i}
                            char={char}
                            charStart={begin + i * perChar}
                            charEnd={begin + (i + 1) * perChar}
                            clock={clock}
                            dimColor={dimColor}
                            activeColor={activeColor}
                            sizeStyle={sizeStyle}
                        />
                    ))}
                </View>
            ) : (
                <Animated.Text
                    allowFontScaling={false}
                    style={[
                        sizeStyle,
                        styles.staticLine,
                        { color: active ? activeColor : dimColor },
                    ]}
                >
                    {content}
                </Animated.Text>
            )}
        </View>
    );
});

const styles = StyleSheet.create({
    line: {
        paddingVertical: space.md,
        paddingHorizontal: space.lg,
    },
    chars: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
    },
    char: {
        textAlign: 'center',
        includeFontPadding: false,
    },
    staticLine: {
        fontWeight: fontWeight.medium,
        textAlign: 'center',
        includeFontPadding: false,
    },
});
