import styles from './Pagination.module.scss';

import Button from '../Button/Button';


type PaginationProps = {
	page: number;
	pageCount: number;
	getHref: (page: number) => string;
};

const Pagination = ({getHref, page, pageCount}: PaginationProps) => {
	return (
		<nav className={styles.pagination} aria-label="Pagination">
			{page > 1 ? (
				<Button to={getHref(page - 1)} variant="secondary" size="small">Previous</Button>
			) : (
				<Button variant="secondary" size="small" disabled>Previous</Button>
			)}
			<span className={styles.status}>Page {page} of {pageCount}</span>
			{page < pageCount ? (
				<Button to={getHref(page + 1)} variant="secondary" size="small">Next</Button>
			) : (
				<Button variant="secondary" size="small" disabled>Next</Button>
			)}
		</nav>
	);
};

export default Pagination;
