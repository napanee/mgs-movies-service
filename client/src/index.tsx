import {ApolloClient, HttpLink, InMemoryCache} from '@apollo/client';
import {ApolloProvider} from '@apollo/client/react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter} from 'react-router-dom';

import App from './components/app';
import './styles/global.scss';


const link = new HttpLink({uri: import.meta.env.VITE_API_URL, credentials: 'include'});
const client = new ApolloClient({link, cache: new InMemoryCache()});
const container = document.getElementById('root');
const root = createRoot(container!);

root.render(
	<BrowserRouter basename="/admin">
		<ApolloProvider client={client}>
			<App />
		</ApolloProvider>
	</BrowserRouter>
);
