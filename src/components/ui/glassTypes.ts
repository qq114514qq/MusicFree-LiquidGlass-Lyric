/** 液态玻璃组件的共享类型：从实现里抽出来，避免两个组件各写一份 */

import type { radius, Colors } from '@/design';
import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

/** 玻璃表面共有的视觉参数 */
interface GlassCommon {
    children?: ReactNode;
    /** 容器圆角 token（默认 md） */
    shape?: keyof typeof radius;
    /** 毛玻璃强度，映射 expo-blur intensity（默认 24） */
    intensity?: number;
    /** 玻璃底色 token（默认 surface；按钮默认 primarySoft） */
    tint?: keyof Colors;
    /** 染色层不透明度覆盖（0~1）；按钮要保留强调色时可传高值 */
    tintAlpha?: number;
    /** 是否显示透镜高光边（默认 true） */
    highlight?: boolean;
    /** 是否启用真毛玻璃 BlurView（默认 true；按钮等密集场景可关，走轻量半透明） */
    blur?: boolean;
    /** 容器样式（尺寸 / 布局） */
    style?: StyleProp<ViewStyle>;
    /** 内容区样式（内距 / 排布），与玻璃容器的圆角裁剪解耦 */
    contentStyle?: StyleProp<ViewStyle>;
}

/** 静态玻璃容器 */
export interface GlassSurfaceProps extends GlassCommon {}

/** 可点玻璃按钮：在 GlassSurface 之上加按压与无障碍 */
export interface GlassButtonProps extends GlassCommon {
    onPress: () => void;
    disabled?: boolean;
    /** 必填：无障碍标签 */
    accessibilityLabel: string;
    /** 只增不减的命中范围 */
    hitSlop?: number;
}

export type { GlassCommon };
