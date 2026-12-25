import {useState} from 'react';
import {Route, Routes} from 'react-router-dom';

import Actors from '@pages/actors';
import Dashboard from '@pages/dashboard';
import Directors from '@pages/directors';
import Login from '@pages/login';
import Movies from '@pages/movies';
import MovieAdd from '@pages/movies/add';
import Setup from '@pages/setup';

import RequireAuth from '@components/auth/RequireAuth';
import {Header, Sidebar} from '@components/core';
import Main from '@components/layout/main';

import * as S from './styles';


const Admin = () => {
	const [isOpen, setIsOpen] = useState(false);
	const toggleDrawer = () => setIsOpen((isOpen) => !isOpen);

	return (
		<S.Box>
			<Header isOpen={isOpen} toggleDrawer={toggleDrawer} />
			<Sidebar isOpen={isOpen} toggleDrawer={toggleDrawer} />
			<Main open={isOpen}>
				<S.DrawerHeader />
				<Routes>
					<Route path="/" element={<Dashboard />} />
					<Route path="movies" element={<Movies />} />
					<Route path="movies/add" element={<MovieAdd />} />
					<Route path="actors" element={<Actors />} />
					<Route path="directors" element={<Directors />} />
				</Routes>
			</Main>
		</S.Box>
	);
};

const App = () => {
	return (
		<Routes>
			<Route path="login" element={<Login />} />
			<Route path="setup" element={<Setup />} />
			<Route path="*" element={<RequireAuth><Admin /></RequireAuth>} />
		</Routes>
	);
};

export default App;
