import { handleShare, type Db } from '../../src/lib/api';

export const onRequestPost = ({ request, env }: { request: Request; env: { DB: Db } }) => handleShare(request, env.DB);
