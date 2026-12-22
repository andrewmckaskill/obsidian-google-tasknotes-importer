import type GoogleTasks from "../GoogleTasksPlugin";
import {
	settingsAreComplete,
	settingsAreCompleteAndLoggedIn,
} from "../view/GoogleTasksSettingTab";
import {
	getAT,
	getET,
	setAT,
	setET,
} from "../helper/LocalStorage";
import { Notice, Platform } from "obsidian";
import { refreshAccessToken } from "./AuthCore";
import type { GoogleTasksSettings } from "../helper/types";
import type { TokenStorage } from "./TokenStorage";
import { REFRESH_TOKEN_SECRET_NAME } from "../GoogleTasksPlugin";

export async function getGoogleAuthToken(
	refreshTokenGetter: () => string | null,
	settings: GoogleTasksSettings,
	storage: TokenStorage
): Promise<string | undefined> {
	if (
		getET() == 0 ||
		isNaN(getET()) ||
		getET() < +new Date()
	) {
		const refreshToken = refreshTokenGetter();
		if (refreshToken != "" && refreshToken != null) {
			const result = await refreshAccessToken(
				refreshToken,
				settings.googleClientId,
				settings.googleClientSecret
			);

			if (!result) {
				console.error("Token refresh failed");
				// Note: In the plugin version, we might want to clear the refresh token.
				// But we shouldn't do it here as it's a side effect.
				// We'll handle that in the plugin-specific logic.
				return undefined;
			}

			storage.setAT(result.accessToken);
			storage.setET(result.expiresAt);
		}
	}

	return storage.getAT();
}

// This is the version used by the Obsidian plugin to maintain backward compatibility and handle Obsidian-specific side effects.
export async function getGoogleAuthTokenForPlugin(plugin: GoogleTasks): Promise<string | undefined> {
	if (!settingsAreCompleteAndLoggedIn(plugin)) return undefined;

	const storage: TokenStorage = {
		getAT: getAT,
		getET: getET,
		setAT: setAT,
		setET: setET,
	};

	const refreshTokenGetter = () => plugin.app.secretStorage.getSecret(REFRESH_TOKEN_SECRET_NAME);

	const token = await getGoogleAuthToken(refreshTokenGetter, plugin.settings, storage);

	if (token === undefined) {
		// This happens if refreshAccessToken returned null
		plugin.app.secretStorage.setSecret(REFRESH_TOKEN_SECRET_NAME, "");
		new Notice("Google login expired. Please re-login in settings.");
	}

	return token;
}

export async function LoginGoogle(plugin: GoogleTasks) {
	if (Platform.isDesktop) {
		if (!settingsAreComplete(plugin)) return;
		const { OAuth2Client } = require("google-auth-library");
		const http = require("http");
		const open = require("open");
		const url = require("url");
		const destroyer = require("server-destroy");
		const oAuth2Client = new OAuth2Client(
			plugin.settings.googleClientId,
			plugin.settings.googleClientSecret,
			"http://127.0.0.1:42813/callback"
		);
		const authorizeUrl = oAuth2Client.generateAuthUrl({
			scope: "https://www.googleapis.com/auth/tasks",
			access_type: "offline",
			prompt: "consent"
		});

		const server = http
			.createServer(async (req: any, res: any) => {
				try {
					if (req.url.indexOf("/callback") > -1) {
						const qs = new url.URL(
							req.url,
							"http://localhost:42813"
						).searchParams;
						const code = qs.get("code");
						res.end(
							"Authentication successful! Please return to obsidian."
						);
						server.destroy();

						const r = await oAuth2Client.getToken(code);

						if (r.tokens.refresh_token) {
							plugin.app.secretStorage.setSecret(REFRESH_TOKEN_SECRET_NAME, r.tokens.refresh_token);
						}
						setAT(r.tokens.access_token ?? "");
						setET(r.tokens.expiry_date ?? 0);

						console.info("Tokens acquired.");
					}
				} catch (e) {
					console.error("Error getting Tokens.");
				}
			})
			.listen(42813, () => {
				open(authorizeUrl, { wait: false }).then((cp: any) =>
					cp.unref()
				);
			});

		destroyer(server);
	} else {
		new Notice("Can't use OAuth on this device");
	}
}
