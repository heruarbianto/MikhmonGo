import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeOut,
  SlideInDown,
  SlideInUp,
  SlideOutUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Eye,
  EyeOff,
  Info,
  X,
  XCircle,
} from 'lucide-react-native';
import { useApp } from '@/context/AppContext';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function ScreenContainer({
  children,
  edges = ['top'],
}: {
  children: React.ReactNode;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
}) {
  const { theme, resetIdleTimer } = useApp();
  return (
    <SafeAreaView
      edges={edges}
      style={{ flex: 1, backgroundColor: theme.bg }}
      onTouchStart={resetIdleTimer}
    >
      <View className="flex-1">{children}</View>
    </SafeAreaView>
  );
}

export function ScreenHeader({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: React.ReactNode;
}) {
  const { theme } = useApp();
  return (
    <View
      className="flex-row items-center justify-between px-4 py-3"
      style={{ borderBottomWidth: 1, borderBottomColor: theme.border }}
    >
      <View className="flex-row items-center flex-1 mr-2">
        {onBack && (
          <TouchableOpacity
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onBack();
            }}
            className="w-10 h-10 rounded-2xl items-center justify-center mr-3"
            style={{ backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border }}
          >
            <ChevronLeft size={20} color={theme.text} />
          </TouchableOpacity>
        )}
        <View className="flex-1">
          <Text
            className="text-lg font-bold tracking-tight"
            style={{ color: theme.text }}
            numberOfLines={1}
          >
            {title}
          </Text>
          {!!subtitle && (
            <Text className="text-xs mt-0.5" style={{ color: theme.textMuted }} numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>
      </View>
      {right && <View className="flex-row items-center gap-2">{right}</View>}
    </View>
  );
}

export function AnimatedCard({
  children,
  index = 0,
  onPress,
  className = '',
  noPadding = false,
}: {
  children: React.ReactNode;
  index?: number;
  onPress?: () => void;
  className?: string;
  noPadding?: boolean;
}) {
  const { theme } = useApp();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const delay = Math.min(index * 45, 320);

  if (onPress) {
    return (
      <AnimatedPressable
        entering={FadeInDown.delay(delay).springify().damping(18)}
        onPressIn={() => {
          scale.value = withSpring(0.975, { damping: 16, stiffness: 320 });
        }}
        onPressOut={() => {
          scale.value = withSpring(1, { damping: 16, stiffness: 320 });
        }}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress();
        }}
        style={[
          animStyle,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
            borderWidth: 1,
          },
        ]}
        className={`rounded-3xl ${noPadding ? '' : 'p-4'} ${className}`}
      >
        {children}
      </AnimatedPressable>
    );
  }

  return (
    <Animated.View
      entering={FadeInDown.delay(delay).springify().damping(18)}
      style={{
        backgroundColor: theme.surface,
        borderColor: theme.border,
        borderWidth: 1,
      }}
      className={`rounded-3xl ${noPadding ? '' : 'p-4'} ${className}`}
    >
      {children}
    </Animated.View>
  );
}

export function GradientMetricCard({
  title,
  value,
  subtitle,
  colors,
  icon,
  onPress,
  index = 0,
}: {
  title: string;
  value: string;
  subtitle?: string;
  colors: [string, string];
  icon: React.ReactNode;
  onPress?: () => void;
  index?: number;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedPressable
      entering={FadeInDown.delay(Math.min(index * 60, 260)).springify().damping(18)}
      onPressIn={() => {
        if (onPress) scale.value = withSpring(0.96, { damping: 15, stiffness: 300 });
      }}
      onPressOut={() => {
        if (onPress) scale.value = withSpring(1, { damping: 15, stiffness: 300 });
      }}
      onPress={() => {
        if (onPress) {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress();
        }
      }}
      style={[animStyle, { flex: 1 }]}
      className="rounded-3xl overflow-hidden"
    >
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ padding: 16, minHeight: 112, justifyContent: 'space-between' }}
      >
        <View className="flex-row items-center justify-between">
          <Text className="text-white/85 text-xs font-semibold tracking-wide uppercase">
            {title}
          </Text>
          <View className="w-9 h-9 rounded-2xl bg-white/20 items-center justify-center">
            {icon}
          </View>
        </View>
        <View className="mt-3">
          <Text className="text-white text-2xl font-extrabold tracking-tight" numberOfLines={1}>
            {value}
          </Text>
          {!!subtitle && (
            <Text className="text-white/80 text-xs mt-0.5" numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>
      </LinearGradient>
    </AnimatedPressable>
  );
}

export function ModernButton({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  size = 'md',
  className = '',
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'outline' | 'ghost';
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const { theme } = useApp();
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const padClass = size === 'sm' ? 'px-3 py-2' : size === 'lg' ? 'px-6 py-4' : 'px-4 py-3';
  const textClass = size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-base' : 'text-sm';

  const handlePress = () => {
    if (disabled || loading) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  if (variant === 'primary') {
    return (
      <AnimatedPressable
        onPressIn={() => {
          scale.value = withSpring(0.96);
        }}
        onPressOut={() => {
          scale.value = withSpring(1);
        }}
        onPress={handlePress}
        disabled={disabled || loading}
        style={[animStyle, { opacity: disabled ? 0.5 : 1 }]}
        className={`rounded-2xl overflow-hidden ${className}`}
      >
        <LinearGradient
          colors={theme.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          className={`flex-row items-center justify-center gap-2 ${padClass}`}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              {icon}
              <Text className={`text-white font-bold ${textClass}`}>{title}</Text>
            </>
          )}
        </LinearGradient>
      </AnimatedPressable>
    );
  }

  const bgMap: Record<string, string> = {
    secondary: theme.surfaceAlt,
    danger: theme.danger,
    success: theme.success,
    outline: 'transparent',
    ghost: 'transparent',
  };

  const txtColor =
    variant === 'danger' || variant === 'success'
      ? '#FFFFFF'
      : variant === 'outline' || variant === 'ghost'
      ? theme.accent
      : theme.text;

  return (
    <AnimatedPressable
      onPressIn={() => {
        scale.value = withSpring(0.96);
      }}
      onPressOut={() => {
        scale.value = withSpring(1);
      }}
      onPress={handlePress}
      disabled={disabled || loading}
      style={[
        animStyle,
        {
          backgroundColor: bgMap[variant],
          borderWidth: variant === 'outline' ? 1.5 : variant === 'secondary' ? 1 : 0,
          borderColor: variant === 'outline' ? theme.accent : theme.border,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
      className={`rounded-2xl flex-row items-center justify-center gap-2 ${padClass} ${className}`}
    >
      {loading ? (
        <ActivityIndicator size="small" color={txtColor} />
      ) : (
        <>
          {icon}
          <Text className={`font-bold ${textClass}`} style={{ color: txtColor }}>
            {title}
          </Text>
        </>
      )}
    </AnimatedPressable>
  );
}

export function ModernInput({
  label,
  icon,
  isPassword = false,
  helper,
  containerClassName = '',
  ...props
}: TextInputProps & {
  label?: string;
  icon?: React.ReactNode;
  isPassword?: boolean;
  helper?: string;
  containerClassName?: string;
}) {
  const { theme } = useApp();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(isPassword);

  return (
    <View className={`mb-3.5 ${containerClassName}`}>
      {!!label && (
        <Text className="text-xs font-semibold mb-1.5 ml-1" style={{ color: theme.textMuted }}>
          {label}
        </Text>
      )}
      <View
        className="flex-row items-center rounded-2xl px-3.5"
        style={{
          backgroundColor: theme.surfaceAlt,
          borderWidth: 1.5,
          borderColor: focused ? theme.accent : theme.border,
          minHeight: 48,
        }}
      >
        {icon && <View className="mr-2.5">{icon}</View>}
        <TextInput
          {...props}
          secureTextEntry={hidden}
          placeholderTextColor={theme.textMuted}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          style={[{ flex: 1, color: theme.text, fontSize: 14, paddingVertical: 10 }, props.style]}
        />
        {isPassword && (
          <TouchableOpacity onPress={() => setHidden((h) => !h)} className="p-1.5">
            {hidden ? (
              <Eye size={18} color={theme.textMuted} />
            ) : (
              <EyeOff size={18} color={theme.accent} />
            )}
          </TouchableOpacity>
        )}
      </View>
      {!!helper && (
        <Text className="text-[11px] mt-1 ml-1" style={{ color: theme.textMuted }}>
          {helper}
        </Text>
      )}
    </View>
  );
}

export interface SelectOption {
  label: string;
  value: string;
  subtitle?: string;
}

export function ModernSelect({
  label,
  value,
  options,
  onChange,
  placeholder = 'Pilih...',
}: {
  label?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  const { theme } = useApp();
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <View className="mb-3.5">
      {!!label && (
        <Text className="text-xs font-semibold mb-1.5 ml-1" style={{ color: theme.textMuted }}>
          {label}
        </Text>
      )}
      <TouchableOpacity
        onPress={() => {
          Haptics.selectionAsync();
          setOpen(true);
        }}
        className="flex-row items-center justify-between rounded-2xl px-3.5"
        style={{
          backgroundColor: theme.surfaceAlt,
          borderWidth: 1.5,
          borderColor: theme.border,
          minHeight: 48,
        }}
      >
        <Text
          className="text-sm flex-1"
          style={{ color: selected ? theme.text : theme.textMuted }}
          numberOfLines={1}
        >
          {selected ? selected.label : placeholder}
        </Text>
        <ChevronDown size={18} color={theme.textMuted} />
      </TouchableOpacity>

      <BottomSheetModal visible={open} onClose={() => setOpen(false)} title={label || placeholder}>
        <ScrollView style={{ maxHeight: 360 }} showsVerticalScrollIndicator={false}>
          {options.map((opt) => {
            const active = opt.value === value;
            return (
              <TouchableOpacity
                key={opt.value}
                onPress={() => {
                  Haptics.selectionAsync();
                  onChange(opt.value);
                  setOpen(false);
                }}
                className="flex-row items-center justify-between px-4 py-3.5 rounded-2xl mb-1.5"
                style={{
                  backgroundColor: active ? theme.accentSoft : theme.surfaceAlt,
                  borderWidth: 1,
                  borderColor: active ? theme.accent : 'transparent',
                }}
              >
                <View className="flex-1 mr-2">
                  <Text
                    className="text-sm font-semibold"
                    style={{ color: active ? theme.accent : theme.text }}
                  >
                    {opt.label}
                  </Text>
                  {!!opt.subtitle && (
                    <Text className="text-xs mt-0.5" style={{ color: theme.textMuted }}>
                      {opt.subtitle}
                    </Text>
                  )}
                </View>
                {active && <Check size={18} color={theme.accent} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </BottomSheetModal>
    </View>
  );
}

export function Badge({
  label,
  tone = 'info',
}: {
  label: string;
  tone?: 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'neutral';
}) {
  const { theme } = useApp();
  const map = {
    success: { bg: 'rgba(16, 185, 129, 0.16)', fg: '#10B981' },
    warning: { bg: 'rgba(245, 158, 11, 0.16)', fg: '#F59E0B' },
    danger: { bg: 'rgba(239, 68, 68, 0.16)', fg: '#EF4444' },
    info: { bg: 'rgba(56, 189, 248, 0.16)', fg: '#0EA5E9' },
    purple: { bg: 'rgba(168, 85, 247, 0.16)', fg: '#A855F7' },
    neutral: { bg: theme.surfaceAlt, fg: theme.textMuted },
  };
  const colors = map[tone];
  return (
    <View className="px-2.5 py-1 rounded-full self-start" style={{ backgroundColor: colors.bg }}>
      <Text className="text-[11px] font-bold" style={{ color: colors.fg }}>
        {label}
      </Text>
    </View>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { theme } = useApp();
  return (
    <View className="flex-row items-center justify-between mb-2.5 mt-4 px-1">
      <Text className="text-sm font-bold tracking-wide uppercase" style={{ color: theme.textMuted }}>
        {title}
      </Text>
      {actionLabel && onAction && (
        <TouchableOpacity onPress={onAction}>
          <Text className="text-xs font-bold" style={{ color: theme.accent }}>
            {actionLabel}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  subtitle,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  const { theme } = useApp();
  return (
    <Animated.View entering={FadeIn} className="items-center justify-center py-12 px-6">
      <View
        className="w-16 h-16 rounded-3xl items-center justify-center mb-4"
        style={{ backgroundColor: theme.accentSoft }}
      >
        {icon}
      </View>
      <Text className="text-base font-bold text-center" style={{ color: theme.text }}>
        {title}
      </Text>
      {!!subtitle && (
        <Text className="text-xs text-center mt-1.5 leading-5" style={{ color: theme.textMuted }}>
          {subtitle}
        </Text>
      )}
      {action && <View className="mt-5">{action}</View>}
    </Animated.View>
  );
}

export function BottomSheetModal({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  const { theme } = useApp();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/60">
        <Pressable className="flex-1" onPress={onClose} />
        <Animated.View
          entering={SlideInDown.springify().damping(22)}
          style={{
            backgroundColor: theme.surface,
            borderTopColor: theme.border,
            borderTopWidth: 1,
          }}
          className="rounded-t-4xl px-5 pt-3 pb-8"
        >
          <View className="w-10 h-1 rounded-full self-center mb-4 bg-slate-500/40" />
          {!!title && (
            <View className="flex-row items-center justify-between mb-4">
              <Text className="text-base font-bold" style={{ color: theme.text }}>
                {title}
              </Text>
              <TouchableOpacity
                onPress={onClose}
                className="w-8 h-8 rounded-full items-center justify-center"
                style={{ backgroundColor: theme.surfaceAlt }}
              >
                <X size={16} color={theme.textMuted} />
              </TouchableOpacity>
            </View>
          )}
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

export function ConfirmModal({
  visible,
  title,
  message,
  confirmLabel = 'Ya',
  cancelLabel = 'Batal',
  danger = true,
  onConfirm,
  onCancel,
}: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { theme } = useApp();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View className="flex-1 items-center justify-center bg-black/65 px-6">
        <Animated.View
          entering={FadeInDown.springify().damping(20)}
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.border,
            borderWidth: 1,
            width: '100%',
            maxWidth: 380,
          }}
          className="rounded-3xl p-5"
        >
          <View
            className="w-12 h-12 rounded-2xl items-center justify-center mb-3"
            style={{
              backgroundColor: danger ? 'rgba(239,68,68,0.16)' : theme.accentSoft,
            }}
          >
            <AlertTriangle size={24} color={danger ? theme.danger : theme.accent} />
          </View>
          <Text className="text-lg font-bold" style={{ color: theme.text }}>
            {title}
          </Text>
          <Text className="text-sm mt-1.5 leading-5" style={{ color: theme.textMuted }}>
            {message}
          </Text>
          <View className="flex-row gap-3 mt-5">
            <ModernButton
              title={cancelLabel}
              variant="secondary"
              onPress={onCancel}
              className="flex-1"
            />
            <ModernButton
              title={confirmLabel}
              variant={danger ? 'danger' : 'primary'}
              onPress={onConfirm}
              className="flex-1"
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

export function FloatingToast() {
  const { toast, dismissToast, theme } = useApp();
  if (!toast) return null;

  const iconMap = {
    success: <CheckCircle2 size={18} color="#10B981" />,
    error: <XCircle size={18} color="#EF4444" />,
    warning: <AlertTriangle size={18} color="#F59E0B" />,
    info: <Info size={18} color="#38BDF8" />,
  };

  return (
    <Animated.View
      entering={SlideInUp.springify().damping(18)}
      exiting={SlideOutUp}
      style={{
        position: 'absolute',
        top: 56,
        left: 16,
        right: 16,
        zIndex: 9999,
      }}
    >
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={dismissToast}
        className="flex-row items-center px-4 py-3.5 rounded-2xl shadow-xl"
        style={{
          backgroundColor: theme.isDark ? '#1E293B' : '#0F172A',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.12)',
        }}
      >
        <View className="mr-3">{iconMap[toast.type]}</View>
        <Text className="text-white text-sm font-medium flex-1">{toast.text}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export function ProgressBar({
  percent,
  color,
  height = 7,
}: {
  percent: number;
  color: string;
  height?: number;
}) {
  const { theme } = useApp();
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <View
      className="w-full rounded-full overflow-hidden"
      style={{ height, backgroundColor: theme.surfaceAlt }}
    >
      <View
        className="h-full rounded-full"
        style={{ width: `${clamped}%`, backgroundColor: color }}
      />
    </View>
  );
}
