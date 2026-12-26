import {ReactNode} from 'react';

import styles from './Alert.module.scss';


const Alert = ({children}: {children: ReactNode}) => {
	return <div className={styles.alert} role="alert">{children}</div>;
};

export default Alert;
