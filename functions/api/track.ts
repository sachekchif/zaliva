import { handleTrack, type Db } from '../../src/lib/api';

export const onRequestGet = ({ request, env }: { request: Request; env: { DB: Db } }) => handleTrack(env.DB, new URL(request.url));
