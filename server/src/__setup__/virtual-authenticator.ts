// Software WebAuthn authenticator for tests (ES256, "none" attestation), so verification runs for real.

import {KeyObject, createHash, generateKeyPairSync, randomBytes, sign} from 'crypto';


type Options = {
	isUserVerified?: boolean;
	origin?: string;
	rpId?: string;
};

const b64 = (data: Uint8Array) => Buffer.from(data).toString('base64url');
const sha256 = (data: Uint8Array | string) => createHash('sha256').update(data).digest();

const cborLength = (major: number, length: number) => {
	if (length < 24) {
		return Buffer.from([(major << 5) | length]);
	}

	if (length < 256) {
		return Buffer.from([(major << 5) | 24, length]);
	}

	return Buffer.from([(major << 5) | 25, length >> 8, length & 0xff]);
};
const cborText = (text: string) => Buffer.concat([cborLength(3, text.length), Buffer.from(text)]);
const cborBytes = (bytes: Uint8Array) => Buffer.concat([cborLength(2, bytes.length), bytes]);

class VirtualAuthenticator {
	readonly credentialId = randomBytes(32);
	counter = 0;

	private readonly privateKey: KeyObject;
	private readonly publicKey: KeyObject;

	constructor(private readonly defaults: Options = {}) {
		({privateKey: this.privateKey, publicKey: this.publicKey} = generateKeyPairSync('ec', {namedCurve: 'P-256'}));
	}

	get id() {
		return b64(this.credentialId);
	}

	private get origin() {
		return this.defaults.origin ?? 'http://localhost:5173';
	}

	private get rpId() {
		return this.defaults.rpId ?? 'localhost';
	}

	private coseKey() {
		const {x, y} = this.publicKey.export({format: 'jwk'}) as {x: string; y: string};

		return Buffer.concat([
			Buffer.from([0xa5, 0x01, 0x02, 0x03, 0x26, 0x20, 0x01]),
			Buffer.from([0x21, 0x58, 0x20]), Buffer.from(x, 'base64url'),
			Buffer.from([0x22, 0x58, 0x20]), Buffer.from(y, 'base64url'),
		]);
	}

	private flags(isUserVerified: boolean, attested: boolean) {
		// 0x01 user present, 0x04 user verified (PIN), 0x40 attested credential data
		return 0x01 | (isUserVerified ? 0x04 : 0) | (attested ? 0x40 : 0);
	}

	private header(rpId: string, flags: number, counter: number) {
		const counterBytes = Buffer.alloc(4);

		counterBytes.writeUInt32BE(counter);

		return Buffer.concat([sha256(rpId), Buffer.from([flags]), counterBytes]);
	}

	private clientData(type: string, challenge: string, origin: string) {
		return Buffer.from(JSON.stringify({type, challenge, origin, crossOrigin: false}));
	}

	register(options: {challenge: string}, overrides: Options = {}) {
		const {origin = this.origin, rpId = this.rpId, isUserVerified = true} = overrides;
		const credentialIdLength = Buffer.alloc(2);

		credentialIdLength.writeUInt16BE(this.credentialId.length);

		const authData = Buffer.concat([
			this.header(rpId, this.flags(isUserVerified, true), this.counter),

			Buffer.alloc(16),

			credentialIdLength,

			this.credentialId,
			this.coseKey(),
		]);
		const attestationObject = Buffer.concat([
			Buffer.from([0xa3]),
			cborText('fmt'), cborText('none'),
			cborText('attStmt'), Buffer.from([0xa0]),
			cborText('authData'), cborBytes(authData),
		]);

		return {
			id: this.id,
			rawId: this.id,
			type: 'public-key',
			response: {
				clientDataJSON: b64(this.clientData('webauthn.create', options.challenge, origin)),
				attestationObject: b64(attestationObject),
				transports: ['usb'],
			},
			clientExtensionResults: {},
			authenticatorAttachment: 'cross-platform',
		};
	}

	authenticate(options: {challenge: string}, overrides: Options & {counter?: number} = {}) {
		const {origin = this.origin, rpId = this.rpId, isUserVerified = true} = overrides;

		this.counter = overrides.counter ?? this.counter + 1;

		const authData = this.header(rpId, this.flags(isUserVerified, false), this.counter);
		const clientDataJSON = this.clientData('webauthn.get', options.challenge, origin);
		const signature = sign('sha256', Buffer.concat([authData, sha256(clientDataJSON)]), this.privateKey);

		return {
			id: this.id,
			rawId: this.id,
			type: 'public-key',
			response: {
				clientDataJSON: b64(clientDataJSON),
				authenticatorData: b64(authData),
				signature: b64(signature),
			},
			clientExtensionResults: {},
			authenticatorAttachment: 'cross-platform',
		};
	}
}

export default VirtualAuthenticator;
