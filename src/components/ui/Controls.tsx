import {useId, type ComponentPropsWithRef, type ReactNode} from 'react';
import {ActionIcon} from '../ActionIcon';

type ButtonProps = ComponentPropsWithRef<'button'> & {
  icon?: string;
  variant?: 'default' | 'primary' | 'quiet' | 'danger';
};

export function Button({icon, variant, title, children, ...props}: ButtonProps) {
  return <button {...props} data-ui="button" data-variant={variant}
    title={title ?? (icon && typeof children === 'string' ? children : undefined)}>
    {icon && <ActionIcon action={icon}/>}
    {children}
  </button>;
}

type IconButtonProps = Omit<ButtonProps, 'children' | 'icon'> & {
  icon: string;
  label: string;
};

export function IconButton({icon, label, title=label, type='button', ...props}: IconButtonProps) {
  return <Button {...props} type={type} icon={icon} title={title} aria-label={label}/>;
}

type Labeled = {label?: ReactNode};
type InputProps = ComponentPropsWithRef<'input'> & Labeled;

function FieldLabel({label, id, children}: {label?: ReactNode; id: string; children: ReactNode}) {
  if (label === undefined) return children;
  return <label data-ui="field" htmlFor={id}><span>{label}</span>{children}</label>;
}

export function Input({label, id, ...props}: InputProps) {
  const generated = useId();
  return <FieldLabel label={label} id={id ?? generated}>
    <input {...props} data-ui="input" id={id ?? (label === undefined ? undefined : generated)}/>
  </FieldLabel>;
}

export function TextField(props: Omit<InputProps, 'type'>) {
  return <Input {...props} type="text"/>;
}

export function NumberField(props: Omit<InputProps, 'type'>) {
  return <Input {...props} type="number"/>;
}

export function TextArea({label, id, ...props}: ComponentPropsWithRef<'textarea'> & Labeled) {
  const generated = useId();
  return <FieldLabel label={label} id={id ?? generated}>
    <textarea {...props} data-ui="textarea" id={id ?? (label === undefined ? undefined : generated)}/>
  </FieldLabel>;
}

export function Select({label, id, ...props}: ComponentPropsWithRef<'select'> & Labeled) {
  const generated = useId();
  return <FieldLabel label={label} id={id ?? generated}>
    <select {...props} data-ui="select" id={id ?? (label === undefined ? undefined : generated)}/>
  </FieldLabel>;
}

type ComboBoxProps = Omit<InputProps, 'type' | 'list'> & {
  options: readonly {value: string; label?: string}[];
};

export function ComboBox({options, ...props}: ComboBoxProps) {
  const list = useId();
  return <>
    <Input {...props} type="text" list={list}/>
    <datalist id={list}>
      {options.map(option => <option key={option.value} value={option.value} label={option.label}/>)}
    </datalist>
  </>;
}

export function Progress(props: ComponentPropsWithRef<'progress'>) {
  return <progress {...props} data-ui="progress"/>;
}
