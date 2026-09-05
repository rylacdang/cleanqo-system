import { Toaster as NativeToaster, toast } from 'sonner-native';
import type { ToasterProps } from 'sonner-native';

const brandStyles: NonNullable<ToasterProps['styles']> = {
  title: {
    color: '#0F172A',
  },
  description: {
    color: '#64748B',
  },
};

const statusStyles: NonNullable<ToasterProps['toastOptions']> = {
  success: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  error: {
    backgroundColor: '#FFF1F2',
    borderColor: '#FECDD3',
  },
  warning: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
  },
  info: {
    backgroundColor: '#F0FAFE',
    borderColor: '#9DE7F7',
  },
  loading: {
    backgroundColor: '#F0FAFE',
    borderColor: '#9DE7F7',
  },
};

export function Toaster({ styles, toastOptions, ...props }: ToasterProps) {
  return (
    <NativeToaster
      {...props}
      styles={{ ...brandStyles, ...styles }}
      toastOptions={{ ...statusStyles, ...toastOptions }}
    />
  );
}

export { toast };
