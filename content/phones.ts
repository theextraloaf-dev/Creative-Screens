/* Phone numbers are typed the way people write them; the links that dial them are worked out here. */
const OMAN = '968';
const LOCAL_DIGITS = 8;

/** The full international number, digits only: "9578 1216" and "+968 9578 1216" both give 96895781216. */
export function fullNumber(display: string): string {
  const digits = display.replace(/\D/g, '').replace(/^00/, '');
  return digits.length === LOCAL_DIGITS ? `${OMAN}${digits}` : digits;
}

export const isPhone = (display: string): boolean => {
  const n = fullNumber(display).length;
  return n >= 10 && n <= 15;
};
