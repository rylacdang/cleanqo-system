import { useState } from 'react';

export function useMeasuredLoads(initialWeight = '', initialLoads?: number | null) {
  const [weight, updateWeight] = useState(initialWeight);
  const [loadsCount, updateLoads] = useState(initialLoads ?? 1);
  const [adjusted, setAdjusted] = useState(initialLoads != null);
  const normalized = weight.trim().replace(',', '.');
  const parsedWeight = /^\d+(?:\.\d{1,2})?$/.test(normalized) ? Number(normalized) : NaN;
  const validWeight = Number.isFinite(parsedWeight) && parsedWeight >= 0.5 && parsedWeight <= 100;
  const suggestedLoads = validWeight ? Math.ceil(parsedWeight / 8) : 1;

  const setWeight = (value: string) => {
    updateWeight(value);

    const next = Number(value.trim().replace(',', '.'));

    if (Number.isFinite(next) && next >= 0.5 && next <= 100) {
      const minimum = Math.ceil(next / 8);

      updateLoads((current) => (adjusted ? Math.max(current, minimum) : minimum));
    }
  };

  const setLoadsCount = (value: number) => {
    setAdjusted(true);
    updateLoads(value);
  };

  const resetMeasurement = () => {
    updateWeight('');
    updateLoads(1);
    setAdjusted(false);
  };

  return {
    weight,
    setWeight,
    parsedWeight,
    validWeight,
    loadsCount,
    setLoadsCount,
    suggestedLoads,
    resetMeasurement,
  };
}
