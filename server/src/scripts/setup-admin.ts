/* oxlint-disable no-console */

// Prints a link to register a YubiKey for the admin account, which is created if missing.
//   development:  pnpm run setup-admin -- you@example.com
//   production:   docker compose exec app node dist/src/scripts/setup-admin.js you@example.com

import {getClientOrigin} from '../auth/config';
import {createSetupToken} from '../auth/session';
import {sequelizeConnection} from '../db/connection';
import {User} from '../db/models';


const main = async () => {
	const email = process.argv[2]?.trim().toLowerCase();

	if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
		throw new Error('Usage: setup-admin <email>');
	}

	const [user] = await User.findOrCreate({
		where: {email},
		defaults: {email, firstName: 'Admin', lastName: 'User', isActive: true},
	});

	const link = `${getClientOrigin()}/admin/setup#token=${createSetupToken(user.id)}`;

	console.log(`Setup link, valid for 15 minutes:\n\n  ${link}\n`);
};

main()
	.then(() => sequelizeConnection.close())
	.catch(async (error: Error) => {
		console.error(error.message);
		await sequelizeConnection.close();
		process.exit(1);
	});
