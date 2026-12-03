export interface TokenStorage {
	getAT: () => string;
	getET: () => number;
	setAT: (token: string) => void;
	setET: (expiry: number) => void;
}
