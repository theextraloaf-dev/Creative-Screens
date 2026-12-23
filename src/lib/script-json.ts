/** JSON to place inside a <script> tag. "<" is written as an escape, so no text can close the tag early. */
export const scriptJson = (value: unknown): string => JSON.stringify(value).replace(/</g, '\\u003c');
