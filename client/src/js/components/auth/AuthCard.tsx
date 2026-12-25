import {Key as IconKey} from '@mui/icons-material';
import {Typography as MuiTypography} from '@mui/material';
import {ReactNode} from 'react';

import * as S from './styles';


type AuthCardProps = {
	title: string;
	description: string;
	children: ReactNode;
};

const AuthCard = ({title, description, children}: AuthCardProps) => {
	return (
		<S.Page>
			<S.Card elevation={3}>
				<IconKey color="primary" fontSize="large" />
				<MuiTypography variant="h4" component="h1">{title}</MuiTypography>
				<MuiTypography color="text.secondary">{description}</MuiTypography>
				{children}
			</S.Card>
		</S.Page>
	);
};

export default AuthCard;
