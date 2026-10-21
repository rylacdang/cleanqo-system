import React, {
  createContext,
  createRef,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, ScrollView, View } from 'react-native';
import { useAuthStore } from '@/store/use-auth-store';
import { storage } from '@/utils/storage';
import { CustomerGuideOverlay } from './customer-guide-overlay';

const TARGETS = [
  'home',
  'book',
  'services',
  'laundry',
  'history',
  'profile',
  'bubbles',
  'notifications',
  'messages',
] as const;

export type CustomerGuideTarget = (typeof TARGETS)[number];
type TargetRefs = Record<CustomerGuideTarget, React.RefObject<View | null>>;

interface CustomerGuideContextValue {
  targets: TargetRefs;
  scroll: React.RefObject<ScrollView | null>;
  pending: boolean;
  setHomeReady: (ready: boolean) => void;
}

const CustomerGuideContext = createContext<CustomerGuideContextValue | null>(null);

export function useCustomerGuide() {
  const context = useContext(CustomerGuideContext);
  if (!context) throw new Error('Customer guide requires CustomerGuideProvider.');
  return context;
}

/** Mounted per account so refs and in-flight reads cannot leak into another customer's tour. */
export function CustomerGuideProvider({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((state) => state.user);
  const [step, setStep] = useState<number | null>(null);
  const [homeReady, setHomeReady] = useState(false);
  const [active, setActive] = useState(AppState.currentState === 'active');
  const scroll = useRef<ScrollView>(null);
  const targets = useMemo(
    () => Object.fromEntries(TARGETS.map((id) => [id, createRef<View>()])) as TargetRefs,
    [],
  );
  const userId = user?.id;
  const customer = !user?.role || user.role === 'customer';

  useEffect(() => {
    let cancelled = false;
    if (userId !== undefined && customer) {
      void storage.getCustomerGuideProgress(userId).then((saved) => {
        if (!cancelled) setStep(saved);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [userId, customer]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) =>
      setActive(state === 'active'),
    );
    return () => subscription.remove();
  }, []);

  const visible = step !== null && homeReady && active && customer;
  const pending = step !== null;
  const context = useMemo(() => ({ targets, scroll, pending, setHomeReady }), [targets, pending]);

  const saveStep = (next: number | 'done') => {
    setStep(next === 'done' ? null : next);
    if (userId !== undefined) void storage.setCustomerGuideProgress(userId, next);
  };

  return (
    <CustomerGuideContext.Provider value={context}>
      <View className="relative flex-1">
        <View
          className="flex-1"
          pointerEvents={visible ? 'none' : 'auto'}
          accessibilityElementsHidden={visible}
          importantForAccessibility={visible ? 'no-hide-descendants' : 'auto'}
        >
          {children}
        </View>
        {visible && (
          <CustomerGuideOverlay
            step={step}
            count={TARGETS.length}
            target={targets[TARGETS[step]]}
            scroll={scroll}
            showServices={TARGETS[step] === 'services'}
            onBack={() => saveStep(Math.max(0, step - 1))}
            onNext={() => saveStep(step === TARGETS.length - 1 ? 'done' : step + 1)}
            onDismiss={() => saveStep('done')}
          />
        )}
      </View>
    </CustomerGuideContext.Provider>
  );
}
