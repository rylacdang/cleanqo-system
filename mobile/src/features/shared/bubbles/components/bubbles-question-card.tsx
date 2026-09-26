import React, { useState } from 'react';
import { Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { BubblesQuestionStep } from '@/types/bubbles';

export const CUSTOMER_BOOKING_STEPS: BubblesQuestionStep[] = [
  {
    id: 'service_type',
    question: 'What laundry service do you need?',
    options: [
      {
        id: 'opt-1',
        number: 1,
        label: 'Wash Only',
        value: 'Wash Only (P80/load)',
        sublabel: 'P80/load · 37 mins',
      },
      {
        id: 'opt-2',
        number: 2,
        label: 'Dry Only',
        value: 'Dry Only (P80/load)',
        sublabel: 'P80/load · 40 mins',
      },
      {
        id: 'opt-3',
        number: 3,
        label: 'Wash & Dry',
        value: 'Wash & Dry (P160/load)',
        sublabel: 'P160/load · 77 mins',
      },
      {
        id: 'opt-4',
        number: 4,
        label: 'Wash, Dry & Fold',
        value: 'Wash, Dry & Fold (P275/load)',
        sublabel: 'P275/load · Full Service',
      },
    ],
  },
  {
    id: 'service_mode',
    question: 'How would you like your laundry handled?',
    options: [
      {
        id: 'mode-1',
        number: 1,
        label: 'Drop-off (Full Service)',
        value: 'Drop-off',
        sublabel: 'Staff handles everything · pick up when ready',
      },
      {
        id: 'mode-2',
        number: 2,
        label: 'Self-Service (DIY)',
        value: 'Self-Service',
        sublabel: 'Operate the machines yourself at the shop',
      },
    ],
  },
  {
    id: 'weight_loads',
    question: 'How heavy is your laundry load?',
    options: [
      {
        id: 'load-1',
        number: 1,
        label: '1 Standard Load',
        value: '1 load (approx 8.0 kg)',
        sublabel: 'Up to 8.0 kg max drum capacity',
      },
      {
        id: 'load-2',
        number: 2,
        label: '2 Loads',
        value: '2 loads (approx 9 - 16 kg)',
        sublabel: 'Between 9 and 16 kg',
      },
      {
        id: 'load-3',
        number: 3,
        label: '3+ Heavy Loads',
        value: '3 loads (17 - 24 kg)',
        sublabel: 'Heavy or multiple laundry bags',
      },
    ],
  },
  {
    id: 'payment_method',
    question: 'How would you like to pay?',
    options: [
      {
        id: 'pay-1',
        number: 1,
        label: 'Cash (Pay at counter)',
        value: 'Cash',
        sublabel: 'Pay at the counter when dropping off',
      },
      {
        id: 'pay-2',
        number: 2,
        label: 'GCash (E-wallet)',
        value: 'GCash',
        sublabel: 'Instant cashless digital payment',
      },
    ],
  },
];

export const STAFF_BOOKING_STEPS: BubblesQuestionStep[] = [
  {
    id: 'service_type',
    question: 'What service is the walk-in guest requesting?',
    options: [
      {
        id: 's-opt-1',
        number: 1,
        label: 'Wash, Dry & Fold',
        value: 'Wash, Dry & Fold (P275/load)',
        sublabel: 'P275/load · Full drop-off service',
      },
      {
        id: 's-opt-2',
        number: 2,
        label: 'Wash & Dry',
        value: 'Wash & Dry (P160/load)',
        sublabel: 'P160/load · Complete cycle',
      },
      {
        id: 's-opt-3',
        number: 3,
        label: 'Wash Only',
        value: 'Wash Only (P80/load)',
        sublabel: 'P80/load · Washer bay only',
      },
      {
        id: 's-opt-4',
        number: 4,
        label: 'Dry Only',
        value: 'Dry Only (P80/load)',
        sublabel: 'P80/load · Dryer bay only',
      },
    ],
  },
  {
    id: 'service_mode',
    question: 'Intake service mode for this order?',
    options: [
      {
        id: 's-mode-1',
        number: 1,
        label: 'Drop-off (Staff intake)',
        value: 'Drop-off',
        sublabel: 'Staff will wash, dry, and fold',
      },
      {
        id: 's-mode-2',
        number: 2,
        label: 'Self-Service (DIY at bay)',
        value: 'Self-Service',
        sublabel: 'Customer operating machines',
      },
    ],
  },
  {
    id: 'weight_loads',
    question: 'Estimated laundry weight / drum loads?',
    options: [
      {
        id: 's-load-1',
        number: 1,
        label: '1 Standard Load (8.0 kg)',
        value: '1 load (8.0 kg)',
        sublabel: 'Single drum load',
      },
      {
        id: 's-load-2',
        number: 2,
        label: '2 Loads (16.0 kg)',
        value: '2 loads (16.0 kg)',
        sublabel: 'Two machine bays',
      },
      {
        id: 's-load-3',
        number: 3,
        label: 'Bulk / Multiple Bags',
        value: '3 loads (24.0 kg)',
        sublabel: 'Large order intake',
      },
    ],
  },
  {
    id: 'payment_status',
    question: 'Payment status at counter?',
    options: [
      {
        id: 's-pay-1',
        number: 1,
        label: 'Paid in Cash',
        value: 'payment status: Paid in Cash',
        sublabel: 'Cash collected at register',
      },
      {
        id: 's-pay-2',
        number: 2,
        label: 'Paid via GCash',
        value: 'payment status: Paid via GCash',
        sublabel: 'Verified GCash reference',
      },
      {
        id: 's-pay-3',
        number: 3,
        label: 'Unpaid (Pay on Pickup)',
        value: 'payment status: Unpaid (Collect on pickup)',
        sublabel: 'Collect upon claiming',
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
        const parts = Object.values(updatedAnswers);
        onSubmit(`For the booking: ${parts.join(', ')}.`);
        return;
      }

      // Full wizard compilation
      const service = updatedAnswers.service_type || 'Wash & Dry';
      const mode = updatedAnswers.service_mode || 'Drop-off';
      const loads = updatedAnswers.weight_loads || '1 load (8kg)';
      const payment = updatedAnswers.payment_method || updatedAnswers.payment_status || 'Cash';

      const compiledPrompt =
        role === 'staff'
          ? `Please intake walk-in booking for ${service}, ${mode}, ${loads}, ${payment}.`
          : `Please create a booking for ${service}, ${mode}, ${loads}, paying with ${payment}.`;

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
    <View className="mx-4 mb-2 rounded-2xl bg-white border border-slate-200/90 p-3.5 shadow-md">
      {/* Header Row: Question Title on Left, Pagination & Close on Right */}
      <View className="flex-row items-center justify-between pb-2.5 border-b border-slate-100">
        <Text
          className="flex-1 text-sm font-bold text-slate-900 tracking-tight pr-2"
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
            <Feather name="chevron-left" size={14} color="#64748B" />
          </TouchableOpacity>

          {/* Stepper Count: e.g. < 1 of 4 > */}
          <Text className="text-[11px] font-semibold text-slate-500">
            {currentStepIndex + 1} of {totalSteps}
          </Text>

          {/* Next Step Chevron */}
          <TouchableOpacity
            onPress={handleNextStep}
            disabled={isLastStep}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
            style={{ opacity: isLastStep ? 0.35 : 1 }}
          >
            <Feather name="chevron-right" size={14} color="#64748B" />
          </TouchableOpacity>

          {/* Close Button */}
          <TouchableOpacity
            onPress={onClose}
            activeOpacity={0.7}
            className="ml-2 pl-1"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="x" size={15} color="#64748B" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Options or Inline Custom Input */}
      {isCustomInputActive ? (
        <View className="py-2.5">
          <View className="flex-row items-center rounded-xl bg-slate-50 border border-[#01B5E5]/40 px-3 py-2 shadow-2xs">
            <TextInput
              value={customInputText}
              onChangeText={setCustomInputText}
              placeholder="Type your custom answer..."
              placeholderTextColor="#94A3B8"
              autoFocus
              returnKeyType={isLastStep ? 'done' : 'next'}
              onSubmitEditing={handleApplyCustomAnswer}
              className="flex-1 text-xs font-semibold text-slate-800"
              style={{ paddingVertical: Platform.OS === 'ios' ? 4 : 2 }}
            />
            <TouchableOpacity
              disabled={!customInputText.trim()}
              onPress={handleApplyCustomAnswer}
              activeOpacity={0.7}
              className={`ml-2 h-7 w-7 rounded-lg items-center justify-center ${
                customInputText.trim() ? 'bg-[#01B5E5]' : 'bg-slate-200'
              }`}
            >
              <Feather name="check" size={14} color="#FFFFFF" />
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
            <Feather name="arrow-left" size={12} color="#64748B" />
            <Text className="ml-1 text-xs font-semibold text-slate-500">Back to options</Text>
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
                  !isLastItem ? 'border-b border-slate-100' : ''
                } ${isSelected ? 'bg-[#E0F7FC]/50 rounded-xl' : ''}`}
              >
                {/* Number Badge */}
                <View className="h-6 w-6 rounded-md bg-[#E0F7FC] border border-[#BAE6FD] items-center justify-center mr-3">
                  <Text className="text-xs font-bold text-[#01B5E5]">{opt.number}</Text>
                </View>

                {/* Option Text and Sublabel */}
                <View className="flex-1 pr-2">
                  <Text className="text-xs font-bold text-slate-800">{opt.label}</Text>
                  {opt.sublabel ? (
                    <Text className="text-[10px] font-normal text-slate-500 mt-0.5">
                      {opt.sublabel}
                    </Text>
                  ) : null}
                </View>

                {/* Selection Arrow */}
                <Feather name="arrow-right" size={13} color="#01B5E5" />
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Footer Controls: "Something else" on Left, "Skip" on Right */}
      <View className="flex-row items-center justify-between pt-2.5 mt-0.5 border-t border-slate-100">
        {!isCustomInputActive ? (
          <TouchableOpacity
            onPress={() => setIsCustomInputActive(true)}
            activeOpacity={0.7}
            className="flex-row items-center py-1 px-1.5"
          >
            <Feather name="edit-2" size={12} color="#64748B" />
            <Text className="ml-1.5 text-xs font-medium text-slate-500">Something else</Text>
          </TouchableOpacity>
        ) : (
          <View />
        )}

        <TouchableOpacity
          onPress={handleNextStep}
          activeOpacity={0.7}
          className="rounded-md bg-slate-100 border border-slate-200/80 px-2.5 py-1"
        >
          <Text className="text-xs font-bold text-slate-600">Skip</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
});
