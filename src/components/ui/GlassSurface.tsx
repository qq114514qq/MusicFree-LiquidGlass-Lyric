/**
 * 液态玻璃表面：RN 层视觉还原 AndroidLiquidGlass 的 backdrop 观感
 *
 * 对齐 Kyant0/Backdrop 的三段效果：
 *   vibrancy()  → 半透明底色 + 饱和提亮（把语义色压到低透明，只借色相）
 *   blur()      → expo-blur 的 BlurView（真毛玻璃，非假色块）
 *   lens()      → 顶部内高光 + 边缘细描边，模拟透镜折射的亮边
 *
 * RN 视图树拿不到「背后内容」的像素做 RuntimeShader 折射，故不追求物理精确的
 * 折射位移，而是用 BlurView + 高光 + 阴影复刻观感：跨 Android/iOS/鸿蒙一致，
 * 不引入 Compose / Kotlin 依赖。
 */
import { BlurView } from 'expo-blur';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { usePressAnimation } from '@/components/hooks/usePressAnimation';
import { borderWidth, radius, space, useColors } from '@/design';
import { colord } from '@/utils/color';

import type { GlassButtonProps, GlassSurfaceProps } from './glassTypes';

/** 高光 / 暗边 / 染色透明度：低到不遮住背后模糊，高到能借到语义色相 */
const HIGHLIGHT_ALPHA = 0.34;
const SHADE_ALPHA = 0.14;
const TINT_ALPHA_BLUR = 0.08;
/** 轻量模式（无 BlurView）靠更实的半透明底色撑出玻璃感 */
const TINT_ALPHA_SOLID = 0.55;

/** 玻璃观感 + 可选真毛玻璃的容器 */
function GlassContainer({
    children,
    shape = 'md',
    intensity = 24,
    tint = 'surface',
    tintAlpha,
    highlight = true,
    blur = true,
    style,
    contentStyle,
}: GlassSurfaceProps) {
    const colors = useColors();
    // 语义色派生：高光用浅色、暗边用深色，染色用调用方给的语义 token
    const alpha = tintAlpha ?? (blur ? TINT_ALPHA_BLUR : TINT_ALPHA_SOLID);
    const glass = useMemo(
        () => ({
            tint: colord(colors[tint]).alpha(alpha).toRgbString(),
            highlight: colord(colors.coverText)
                .alpha(HIGHLIGHT_ALPHA)
                .toRgbString(),
            shade: colord(colors.coverScrim).alpha(SHADE_ALPHA).toRgbString(),
        }),
        [colors, tint, alpha],
    );

    return (
        <View style={[styles.base, { borderRadius: radius[shape] }, style]}>
            {blur ? (
                <BlurView
                    intensity={intensity}
                    tint="default"
                    style={StyleSheet.absoluteFill}
                />
            ) : null}
            <View
                style={[
                    StyleSheet.absoluteFill,
                    { backgroundColor: glass.tint },
                ]}
                pointerEvents="none"
            />
            {highlight ? (
                <View
                    style={[
                        styles.highlightRing,
                        {
                            borderColor: glass.highlight,
                            borderBottomColor: glass.shade,
                        },
                    ]}
                    pointerEvents="none"
                />
            ) : null}
            <View style={contentStyle}>{children}</View>
        </View>
    );
}

/** 静态玻璃容器（不可点）：默认开真毛玻璃，适合底栏等大面积玻璃 */
export function GlassSurface(props: GlassSurfaceProps) {
    return <GlassContainer {...props} />;
}

/**
 * 可点玻璃按钮：在玻璃观感上叠一个 Pressable，按压用项目统一的
 * usePressAnimation（跟手 + 同时长），不另起一套动画。默认关 BlurView
 * 走轻量模式——按钮数量多，逐个开毛玻璃会拖慢列表滚动。
 */
export function GlassButton({
    onPress,
    disabled = false,
    accessibilityLabel,
    hitSlop,
    blur = false,
    ...surface
}: GlassButtonProps) {
    const { animatedStyle, onPressIn, onPressOut } = usePressAnimation(
        0.97,
        disabled,
    );
    return (
        <Pressable
            onPress={disabled ? undefined : onPress}
            onPressIn={disabled ? undefined : onPressIn}
            onPressOut={disabled ? undefined : onPressOut}
            disabled={disabled}
            hitSlop={hitSlop}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
        >
            <Animated.View style={animatedStyle}>
                <GlassContainer {...surface} blur={blur} />
            </Animated.View>
        </Pressable>
    );
}

const styles = StyleSheet.create({
    base: {
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: space.xs },
        shadowOpacity: 0.16,
        shadowRadius: 14,
        elevation: 6,
    },
    highlightRing: {
        ...StyleSheet.absoluteFill,
        borderWidth: borderWidth.hairline,
    },
});
