import 'goey-toast/styles.css';
import { GooeyToaster, type GooeyToasterProps } from 'goey-toast';
import { useAppearance } from '@/hooks/use-appearance';
import { useFlashToast } from '@/hooks/use-flash-toast';

function Toaster({ ...props }: GooeyToasterProps) {
    const { appearance } = useAppearance();

    useFlashToast();

    return (
        <GooeyToaster
            theme={appearance === 'dark' ? 'dark' : 'light'}
            position="top-center"
            preset="bouncy"
            bounce={0.5}
            spring
            duration={3500}
            {...props}
        />
    );
}

export { Toaster };
