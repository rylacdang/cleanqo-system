import { commonTagalog } from './tagalog/common';
import { authTagalog } from './tagalog/auth';
import { bookingTagalog } from './tagalog/booking';
import { customerTagalog } from './tagalog/customer';
import { staffTagalog } from './tagalog/staff';
import { profileTagalog } from './tagalog/profile';
import { bubblesChatTagalog } from './tagalog/bubbles-chat';

/** Combined dictionary. Keys remain the existing English interface copy. */
export const tagalog = {
  ...commonTagalog,
  ...authTagalog,
  ...bookingTagalog,
  ...customerTagalog,
  ...staffTagalog,
  ...profileTagalog,
  ...bubblesChatTagalog,
} as const;
