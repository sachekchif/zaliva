import { handleCrew, type Db } from '../../src/lib/api';

export const onRequestGet = ({ request, env }: { request: Request; env: { DB: Db } }) => handleCrew(env.DB, new URL(request.url));
