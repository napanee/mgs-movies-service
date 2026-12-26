import {Route, Routes} from 'react-router-dom';

import Dashboard from '@pages/dashboard';
import Login from '@pages/login';
import Movies from '@pages/movies';
import MovieAdd from '@pages/movies/add';
import Setup from '@pages/setup';

import RequireAuth from '@components/auth/RequireAuth';
import Shell from '@components/layout/Shell';


const App = () => {
	return (
		<Routes>
			<Route path="login" element={<Login />} />
			<Route path="setup" element={<Setup />} />
			<Route element={<RequireAuth><Shell /></RequireAuth>}>
				<Route path="/" element={<Dashboard />} />
				<Route path="movies" element={<Movies />} />
				<Route path="movies/add" element={<MovieAdd />} />
				<Route path="*" element={null} />
			</Route>
		</Routes>
	);
};

export default App;
