import {ButtonHTMLAttributes, ReactNode} from 'react';
import {Link} from 'react-router-dom';

import styles from './Button.module.scss';


type Variant = 'primary' | 'secondary';
type Size = 'medium' | 'large' | 'small';

type CommonProps = {
	children: ReactNode;
	fullWidth?: boolean;
	size?: Size;
	variant?: Variant;
};

type ButtonProps = CommonProps & ButtonHTMLAttributes<HTMLButtonElement> & {to?: undefined};
type LinkProps = CommonProps & {to: string};

const Button = ({
	children,
	fullWidth = false,
	size = 'medium',
	variant = 'primary',
	...props
}: ButtonProps | LinkProps) => {
	const className = [styles.button, styles[variant], styles[size], fullWidth && styles.fullWidth]
		.filter(Boolean)
		.join(' ');

	if (props.to !== undefined) {
		return <Link className={className} to={props.to}>{children}</Link>;
	}

	return <button className={className} type="button" {...props}>{children}</button>;
};

export default Button;
