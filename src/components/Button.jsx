function Button({
  children,
  variant = 'primary',
  size = '',
  onClick,
  type = 'button',
  disabled = false,
  className = '',
  ...rest
}) {
  const classes = ['btn'];

  if (variant === 'primary') {
    classes.push('btn-primary');
  } else if (variant === 'emerald') {
    classes.push('btn-emerald');
  } else if (variant === 'secondary') {
    classes.push('btn-secondary');
  } else if (variant === 'danger') {
    classes.push('btn-danger');
  } else if (variant === 'outline-light') {
    classes.push('btn-outline-light');
  }

  if (size === 'sm') {
    classes.push('btn-sm');
  } else if (size === 'lg') {
    classes.push('btn-lg');
  }

  if (className) {
    classes.push(className);
  }

  return (
    <button
      className={classes.join(' ')}
      onClick={onClick}
      type={type}
      disabled={disabled}
      {...rest}
    >
      {children}
    </button>
  );
}

export default Button;
