import {Paper as MuiPaper} from '@mui/material';
import {styled} from '@mui/material/styles';


export const Page = styled('div')`
	display: flex;
	align-items: center;
	justify-content: center;
	padding: ${({theme}) => theme.spacing(2)};
	min-height: 100vh;
`;

export const Card = styled(MuiPaper)`
	display: flex;
	flex-direction: column;
	align-items: center;
	padding: ${({theme}) => theme.spacing(5, 4)};
	width: 100%;
	max-width: 400px;
	text-align: center;
	gap: ${({theme}) => theme.spacing(2)};
`;
