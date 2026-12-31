export default function DecryptedText({
  text,
  className = '',
  parentClassName = '',
  /* eslint-disable no-unused-vars */
  speed,
  maxIterations,
  sequential,
  revealDirection,
  useOriginalCharsOnly,
  characters,
  encryptedClassName,
  animateOn,
  /* eslint-enable no-unused-vars */
  ...props
}) {
  return (
    <span
      className={parentClassName}
      style={{ display: 'inline-block', whiteSpace: 'pre-wrap' }}
      {...props}
    >
      <span className={className}>
        {text}
      </span>
    </span>
  );
}
