import {Logout as IconLogout, Menu as IconMenu} from '@mui/icons-material';
import {
	IconButton as MuiIconButton,
	Toolbar as MuiToolbar,
	Typography as MuiTypography,
} from '@mui/material';
import {useNavigate} from 'react-router-dom';

import {post} from '@auth/post';

import * as S from './styles';


type HeaderProps = {
	isOpen: boolean;
	toggleDrawer: () => void;
};

const Header = ({isOpen, toggleDrawer: handleClick}: HeaderProps) => {
	const navigate = useNavigate();

	const handleLogout = async () => {
		await post('/auth/logout');
		navigate('/login', {replace: true});
	};

	return (
		<S.AppBar position="fixed" open={isOpen}>
			<MuiToolbar>
				<S.IconButton open={isOpen} aria-label="open drawer" onClick={handleClick} edge="start">
					<IconMenu />
				</S.IconButton>
				<MuiTypography variant="h6" noWrap component="div" sx={{flexGrow: 1}}>
					Movie Database
				</MuiTypography>
				<MuiIconButton color="inherit" aria-label="log out" onClick={handleLogout} edge="end">
					<IconLogout />
				</MuiIconButton>
			</MuiToolbar>
		</S.AppBar>
	);
};

export default Header;
