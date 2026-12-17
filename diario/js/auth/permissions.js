import { SERIES } from '../models/Turma.js';

const seriesIds = new Set(SERIES.map(({ id }) => id));

export function resolverAcesso(user, profile) {
  if (!user?.email || !user.emailVerified || !profile || profile.active !== true) return null;
  if (String(profile.email).toLowerCase() !== user.email.toLowerCase()) return null;

  if (profile.role === 'admin' && Array.isArray(profile.classIds)) {
    return { role: 'admin', classIds: SERIES.map(({ id }) => id) };
  }

  if (
    profile.role === 'professor' &&
    Array.isArray(profile.classIds) &&
    profile.classIds.length === 1 &&
    seriesIds.has(profile.classIds[0])
  ) {
    return { role: 'professor', classIds: profile.classIds };
  }

  return null;
}
