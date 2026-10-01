import React, { useEffect, useState, type ComponentType } from 'react';

export function withLazyModal<Props extends { visible: boolean }>(Component: ComponentType<Props>) {
  return function LazyModal(props: Props) {
    const [hasOpened, setHasOpened] = useState(props.visible);

    useEffect(() => {
      if (props.visible) setHasOpened(true);
    }, [props.visible]);

    // Keep the mounted modal after first use so drafts and close animations survive.
    if (!props.visible && !hasOpened) return null;
    return <Component {...props} />;
  };
}
