import { google } from 'googleapis';
import Youtubechannel from '../../models/Youtubechannel.js';

const oauth2Client = new google.auth.OAuth2(
  process.env.YOUTUBE_CLIENT_ID,
  process.env.YOUTUBE_CLIENT_SECRET,
  process.env.YOUTUBE_REDIRECT_URL
);

export const refreshTokenIfNeeded = async (channel) => {
  if (new Date() > new Date(channel.expiresAt)) {
    const { credentials } = await oauth2Client.refreshToken(channel.refreshToken);
    channel.accessToken = credentials.access_token;
    channel.expiresAt = new Date(Date.now() + credentials.expiry_date * 1000);
    await channel.save();
  }
  return channel;
};