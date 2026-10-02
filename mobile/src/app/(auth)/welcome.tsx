import { Redirect } from 'expo-router';
import { WelcomeScreen } from '@/features/welcome/components/welcome-screen';
import { useAuthStore } from '@/store/use-auth-store';

export default function Welcome() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (isAuthenticated) return <Redirect href="/" />;

  return <WelcomeScreen />;
}
