export async function refreshAccessToken(
	refreshToken: string,
	clientId: string,
	clientSecret: string
): Promise<{ accessToken: string; expiresAt: number } | null> {
	const refreshBody = {
		client_id: clientId,
		client_secret: clientSecret,
		grant_type: "refresh_token",
		refresh_token: refreshToken,
	};
	const response = await fetch("https://oauth2.googleapis.com/token", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(refreshBody),
	});

	if (!response.ok) {
		return null;
	}

	const tokenData = await response.json();
	if (!tokenData.access_token) {
		return null;
	}

	return {
		accessToken: tokenData.access_token,
		expiresAt: +new Date() + (tokenData.expires_in ?? 3600) * 1000,
	};
}
