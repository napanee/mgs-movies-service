import {Box, Theme, css, styled} from '@mui/material';


const frame = css`
	overflow: hidden;
	position: relative;
	height: 200px;
`;

// Same breakpoints as the toolbar mixin, so the sticky preview stops right below the fixed header.
const belowToolbar = ({theme}: {theme: Theme}) => {
	return Object.fromEntries(
		Object.entries(theme.mixins.toolbar).map(([key, value]) => {
			if (key === 'minHeight') {
				return ['top', value];
			}

			return [key, {top: (value as {minHeight?: number}).minHeight}];
		})
	);
};

export const Preview = styled(Box)`
	${belowToolbar}
	display: flex;
	gap: 10px;
	position: sticky;
	margin-bottom: 16px;
	padding: 8px 0;

	${({theme}) => {
		// Above the image list, below the fixed header.
		const zIndex = theme.zIndex.appBar - 1;

		return css`
			z-index: ${zIndex};
			background-color: ${theme.palette.background.default};
		`;
	}}
`;

export const Poster = styled(Box)`
	${frame}
	aspect-ratio: 2 / 3;

	${({theme}) => css`
		background-color: ${theme.palette.grey[300]};
	`}

	> img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
`;

export const Backdrop = styled(Box)`
	${frame}
	aspect-ratio: 16 / 9;

	${({theme}) => css`
		background-color: ${theme.palette.grey[300]};
	`}

	> img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	> .logo {
		position: absolute;
		bottom: 10px;
		left: 10px;
		width: auto;
		max-width: 50%;
		height: auto;
		max-height: 40%;
		object-fit: contain;
	}
`;
