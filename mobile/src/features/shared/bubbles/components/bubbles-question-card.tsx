import { themeKeyboardAppearance, themeColor, useTheme } from '@/theme';
import { t, useTranslation, localizeSystemText } from '@/localization';
import React, { useState } from 'react';
import { Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { BubblesQuestionStep } from '@/types/bubbles';

export const CUSTOMER_BOOKING_STEPS: BubblesQuestionStep[] = [
  {
    id: 'service_type',
    get question() {
      return t('What laundry service do you need?');
    },
    options: [
      {
        id: 'opt-1',
        number: 1,
        get label() {
          return t('Wash Only');
        },
        value: 'Wash Only (P80/load)',
        get sublabel() {
          return t('P80/load · 37 mins');
        },
      },
      {
        id: 'opt-2',
        number: 2,
        get label() {
          return t('Dry Only');
        },
        value: 'Dry Only (P80/load)',
        get sublabel() {
          return t('P80/load · 40 mins');
        },
      },
      {
        id: 'opt-3',
        number: 3,
        get label() {
          return t('Wash & Dry');
        },
        value: 'Wash & Dry (P160/load)',
        get sublabel() {
          return t('P160/load · 77 mins');
        },
      },
      {
        id: 'opt-4',
        number: 4,
        get label() {
          return t('Wash, Dry & Fold');
        },
        value: 'Wash, Dry & Fold (P275/load)',
        get sublabel() {
          return t('P275/load · Full Service');
        },
      },
    ],
  },
  {
    id: 'service_mode',
    get question() {
      return t('How would you like your laundry handled?');
    },
    options: [
      {
        id: 'mode-1',
        number: 1,
        get label() {
          return t('Drop-off (Full Service)');
        },
        value: 'Drop-off',
        get sublabel() {
          return t('Staff handles everything · pick up when ready');
        },
      },
      {
        id: 'mode-2',
        number: 2,
        get label() {
          return t('Self-Service (DIY)');
        },
        value: 'Self-Service',
        get sublabel() {
          return t('Operate the machines yourself at the shop');
        },
      },
    ],
  },
  {
    id: 'payment_method',
    get question() {
      return t('How would you like to pay?');
    },
    options: [
      {
        id: 'pay-1',
        number: 1,
        get label() {
          return t('Cash (Pay at counter)');
        },
        value: 'Cash',
        get sublabel() {
          return t('Pay at the counter when dropping off');
        },
      },
      {
        id: 'pay-2',
        number: 2,
        get label() {
          return t('GCash (E-wallet)');
        },
        value: 'GCash',
        get sublabel() {
          return t('Instant cashless digital payment');
        },
      },
    ],
  },
];

export const STAFF_BOOKING_STEPS: BubblesQuestionStep[] = [
  {
    id: 'service_type',
    get question() {
      return t('What service is the walk-in guest requesting?');
    },
    options: [
      {
        id: 's-opt-1',
        number: 1,
        get label() {
          return t('Wash, Dry & Fold');
        },
        value: 'Wash, Dry & Fold (P275/load)',
        get sublabel() {
          return t('P275/load · Full drop-off service');
        },
      },
      {
        id: 's-opt-2',
        number: 2,
        get label() {
          return t('Wash & Dry');
        },
        value: 'Wash & Dry (P160/load)',
        get sublabel() {
          return t('P160/load · Complete cycle');
        },
      },
      {
        id: 's-opt-3',
        number: 3,
        get label() {
          return t('Wash Only');
        },
        value: 'Wash Only (P80/load)',
        get sublabel() {
          return t('P80/load · Washer bay only');
        },
      },
      {
        id: 's-opt-4',
        number: 4,
        get label() {
          return t('Dry Only');
        },
        value: 'Dry Only (P80/load)',
        get sublabel() {
          return t('P80/load · Dryer bay only');
        },
      },
    ],
  },
  {
    id: 'service_mode',
    get question() {
      return t('Intake service mode for this order?');
    },
    options: [
      {
        id: 's-mode-1',
        number: 1,
        get label() {
          return t('Drop-off (Staff intake)');
        },
        value: 'Drop-off',
        get sublabel() {
          return t('Staff will wash, dry, and fold');
        },
      },
      {
        id: 's-mode-2',
        number: 2,
        get label() {
          return t('Self-Service (DIY at bay)');
        },
        value: 'Self-Service',
        get sublabel() {
          return t('Customer operating machines');
        },
      },
    ],
  },
  {
    id: 'weight_loads',
    get question() {
      return t('Estimated laundry weight / drum loads?');
    },
    options: [
      {
        id: 's-load-1',
        number: 1,
        get label() {
          return t('1 Standard Load (8.0 kg)');
        },
        value: '1 load (8.0 kg)',
        get sublabel() {
          return t('Single drum load');
        },
      },
      {
        id: 's-load-2',
        number: 2,
        get label() {
          return t('2 Loads (16.0 kg)');
        },
        value: '2 loads (16.0 kg)',
        get sublabel() {
          return t('Two machine bays');
        },
      },
      {
        id: 's-load-3',
        number: 3,
        get label() {
          return t('Bulk / Multiple Bags');
        },
        value: '3 loads (24.0 kg)',
        get sublabel() {
          return t('Large order intake');
        },
      },
    ],
  },
  {
    id: 'payment_status',
    get question() {
      return t('Payment status at counter?');
    },
    options: [
      {
        id: 's-pay-1',
        number: 1,
        get label() {
          return t('Paid in Cash');
        },
        value: 'payment status: Paid in Cash',
        get sublabel() {
          return t('Cash collected at register');
        },
      },
      {
        id: 's-pay-2',
        number: 2,
        get label() {
          return t('Paid via GCash');
        },
        value: 'payment status: Paid via GCash',
        get sublabel() {
          return t('Verified GCash reference');
        },
      },
      {
        id: 's-pay-3',
        number: 3,
        get label() {
          return t('Unpaid (Pay on Pickup)');
        },
        value: 'payment status: Unpaid (Collect on pickup)',
        get sublabel() {
          return t('Collect upon claiming');
        },
      },
    ],
  },
];

interface BubblesQuestionCardProps {
  role: 'customer' | 'staff';
  steps?: BubblesQuestionStep[];
  onClose: () => void;
  onSubmit: (compiledMessage: string) => void;
  onCustomReply?: () => void;
}

export const BubblesQuestionCard = React.memo(function BubblesQuestionCard({
  role,
  steps: stepsProp,
  onClose,
  onSubmit,
}: BubblesQuestionCardProps) {
  useTheme();
  const { t } = useTranslation();
  const defaultSteps = role === 'staff' ? STAFF_BOOKING_STEPS : CUSTOMER_BOOKING_STEPS;
  const steps = stepsProp && stepsProp.length > 0 ? stepsProp : defaultSteps;

  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isCustomInputActive, setIsCustomInputActive] = useState(false);
  const [customInputText, setCustomInputText] = useState('');

  const currentStep = steps[currentStepIndex] || steps[0];
  const totalSteps = steps.length;
  const isFirstStep = currentStepIndex === 0;
  const isLastStep = currentStepIndex === totalSteps - 1;

  const handleApplyCustomAnswer = () => {
    const trimmed = customInputText.trim();
    if (!trimmed) return;
    setIsCustomInputActive(false);
    setCustomInputText('');
    handleSelectOption(trimmed);
  };

  const handleSelectOption = (value: string) => {
    const updatedAnswers = {
      ...answers,
      [currentStep.id]: value,
    };
    setAnswers(updatedAnswers);
    setIsCustomInputActive(false);
    setCustomInputText('');

    if (isLastStep) {
      const isPartialFlow = steps.length < 4;

      if (isPartialFlow) {
        const parts = Object.values(updatedAnswers).map(localizeSystemText);
        onSubmit(t('For the booking: {details}.', { details: parts.join(', ') }));
        return;
      }

      // Full wizard compilation
      const service = localizeSystemText(updatedAnswers.service_type || 'Wash & Dry');
      const mode = localizeSystemText(updatedAnswers.service_mode || 'Drop-off');
      const loads = role === 'staff' ? localizeSystemText(updatedAnswers.weight_loads || '') : '';
      const payment = localizeSystemText(
        updatedAnswers.payment_method || updatedAnswers.payment_status || 'Cash',
      );

      const compiledPrompt =
        role === 'staff'
          ? t('Please intake walk-in booking for {service}, {mode}, {loads}, {payment}.', {
              service,
              mode,
              loads,
              payment,
            })
          : t('Please create a booking for {service}, {mode}, paying with {payment}.', {
              service,
              mode,
              payment,
            });

      onSubmit(compiledPrompt);
    } else {
      setCurrentStepIndex((prev) => Math.min(prev + 1, totalSteps - 1));
    }
  };

  const handlePrevStep = () => {
    if (!isFirstStep) {
      setIsCustomInputActive(false);
      setCustomInputText('');
      setCurrentStepIndex((prev) => Math.max(prev - 1, 0));
    }
  };

  const handleNextStep = () => {
    if (!isLastStep) {
      setIsCustomInputActive(false);
      setCustomInputText('');
      setCurrentStepIndex((prev) => Math.min(prev + 1, totalSteps - 1));
    }
  };

  return (
    <View className="mx-4 mb-2 rounded-2xl bg-white border border-slate-200/90 p-3.5 shadow-md dark:bg-slate-900 dark:border-slate-700/90">
      {/* Header Row: Question Title on Left, Pagination & Close on Right */}
      <View className="flex-row items-center justify-between pb-2.5 border-b border-slate-100 dark:border-slate-800">
        <Text
          className="flex-1 text-sm font-bold text-slate-900 tracking-tight pr-2 dark:text-slate-100"
          numberOfLines={1}
        >
          {currentStep.question}
        </Text>

        <View className="flex-row items-center gap-1.5">
          {/* Previous Step Chevron */}
          <TouchableOpacity
            onPress={handlePrevStep}
            disabled={isFirstStep}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            style={{ opacity: isFirstStep ? 0.35 : 1 }}
          >
            <Feather name="chevron-left" size={14} color={themeColor('#64748B')} />
          </TouchableOpacity>

          {/* Stepper Count: e.g. < 1 of 4 > */}
          <Text className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {currentStepIndex + 1} {t('of')} {totalSteps}
          </Text>

          {/* Next Step Chevron */}
          <TouchableOpacity
            onPress={handleNextStep}
            disabled={isLastStep}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            style={{ opacity: isLastStep ? 0.35 : 1 }}
          >
            <Feather name="chevron-right" size={14} color={themeColor('#64748B')} />
          </TouchableOpacity>

          {/* Close Button */}
          <TouchableOpacity
            onPress={onClose}
            activeOpacity={0.7}
            className="ml-2 pl-1"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="x" size={15} color={themeColor('#64748B')} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Options or Inline Custom Input */}
      {isCustomInputActive ? (
        <View className="py-2.5">
          <View className="flex-row items-center rounded-xl bg-slate-50 border border-[#01B5E5]/40 px-3 py-2 shadow-2xs dark:bg-slate-950">
            <TextInput
              keyboardAppearance={themeKeyboardAppearance()}
              value={customInputText}
              onChangeText={setCustomInputText}
              placeholder={t('Type your custom answer...')}
              placeholderTextColor={themeColor('#94A3B8')}
              autoFocus
              returnKeyType={isLastStep ? 'done' : 'next'}
              onSubmitEditing={handleApplyCustomAnswer}
              className="flex-1 text-xs font-semibold text-slate-800 dark:text-slate-200"
              style={{ paddingVertical: Platform.OS === 'ios' ? 4 : 2 }}
            />
            <TouchableOpacity
              disabled={!customInputText.trim()}
              onPress={handleApplyCustomAnswer}
              activeOpacity={0.7}
              className={`ml-2 h-7 w-7 rounded-lg items-center justify-center ${
                customInputText.trim() ? 'bg-[#01B5E5]' : 'bg-slate-200 dark:bg-slate-700'
              }`}
            >
              <Feather name="check" size={14} color={themeColor('#FFFFFF')} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => {
              setIsCustomInputActive(false);
              setCustomInputText('');
            }}
            activeOpacity={0.7}
            className="mt-2.5 flex-row items-center self-start px-1"
          >
            <Feather name="arrow-left" size={12} color={themeColor('#64748B')} />
            <Text className="ml-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              {t('Back to options')}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View className="py-1">
          {currentStep.options.map((opt, index) => {
            const isSelected = answers[currentStep.id] === opt.value;
            const isLastItem = index === currentStep.options.length - 1;

            return (
              <TouchableOpacity
                key={opt.id}
                onPress={() => handleSelectOption(opt.value)}
                activeOpacity={0.7}
                className={`flex-row items-center py-2.5 px-2 ${
                  !isLastItem ? 'border-b border-slate-100 dark:border-slate-800' : ''
                } ${isSelected ? 'bg-[#E0F7FC]/50 rounded-xl dark:bg-[#083344]/50' : ''}`}
              >
                {/* Number Badge */}
                <View className="h-6 w-6 rounded-md bg-[#E0F7FC] border border-[#BAE6FD] items-center justify-center mr-3 dark:bg-[#083344] dark:border-[#075985]">
                  <Text className="text-xs font-bold text-[#01B5E5]">{opt.number}</Text>
                </View>

                {/* Option Text and Sublabel */}
                <View className="flex-1 pr-2">
                  <Text className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    {opt.label}
                  </Text>
                  {opt.sublabel ? (
                    <Text className="text-[10px] font-normal text-slate-500 mt-0.5 dark:text-slate-400">
                      {opt.sublabel}
                    </Text>
                  ) : null}
                </View>

                {/* Selection Arrow */}
                <Feather name="arrow-right" size={13} color={themeColor('#01B5E5')} />
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Footer Controls: "Something else" on Left, "Skip" on Right */}
      <View className="flex-row items-center justify-between pt-2.5 mt-0.5 border-t border-slate-100 dark:border-slate-800">
        {!isCustomInputActive ? (
          <TouchableOpacity
            onPress={() => setIsCustomInputActive(true)}
            activeOpacity={0.7}
            className="flex-row items-center py-1 px-1.5"
          >
            <Feather name="edit-2" size={12} color={themeColor('#64748B')} />
            <Text className="ml-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('Something else')}
            </Text>
          </TouchableOpacity>
        ) : (
          <View />
        )}

        <TouchableOpacity
          onPress={isLastStep ? onClose : handleNextStep}
          activeOpacity={0.7}
          className="rounded-md bg-slate-100 border border-slate-200/80 px-2.5 py-1 dark:bg-slate-800 dark:border-slate-700/80"
        >
          <Text className="text-xs font-bold text-slate-600 dark:text-slate-300">{t('Skip')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});
