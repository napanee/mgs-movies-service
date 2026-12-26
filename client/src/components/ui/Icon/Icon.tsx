import {SVGProps} from 'react';


const paths = {
	actors: (
		<>
			<circle cx="9" cy="8" r="3.5" />
			<path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
			<path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2.2.6 3.5 2.6 3.5 5.5" />
		</>
	),
	dashboard: (
		<>
			<rect x="3" y="3" width="7" height="9" rx="1.5" />
			<rect x="14" y="3" width="7" height="5" rx="1.5" />
			<rect x="14" y="12" width="7" height="9" rx="1.5" />
			<rect x="3" y="16" width="7" height="5" rx="1.5" />
		</>
	),
	directors: (
		<>
			<path d="M3 10v4h4l7 5V5L7 10H3z" />
			<path d="M17.5 8.5a5 5 0 0 1 0 7" />
		</>
	),
	genres: (
		<>
			<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" />
			<circle cx="7.5" cy="7.5" r="1.5" />
		</>
	),
	key: (
		<>
			<circle cx="8" cy="15" r="4" />
			<path d="M11 12l9-9M16 7l3 3M14 9l2 2" />
		</>
	),
	logout: <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />,
	movies: (
		<>
			<rect x="3" y="3" width="18" height="18" rx="2" />
			<path d="M7 3v18M17 3v18M3 8h4M3 12h18M3 16h4M17 8h4M17 16h4" />
		</>
	),
	plus: <path d="M12 5v14M5 12h14" />,
};

export type IconName = keyof typeof paths;

type IconProps = Omit<SVGProps<SVGSVGElement>, 'name'> & {
	name: IconName;
	size?: number;
};

const Icon = ({name, size = 20, ...props}: IconProps) => {
	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={1.75}
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			{...props}
		>
			{paths[name]}
		</svg>
	);
};

export default Icon;
