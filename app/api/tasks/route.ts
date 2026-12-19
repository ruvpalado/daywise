import { randomUUID } from "node:crypto";
import { getPool } from "../../../lib/db";
import { ownerSession } from "../../../lib/session";
import { sameOrigin, taskInput } from "../../../lib/access";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const columns = 'id, title, priority, "dueDate", completed, "createdAt"';

async function handler(request: Request) {
  try {
    const session = await ownerSession();
    if (!session)
      return Response.json({ error: "SIGN_IN_REQUIRED" }, { status: 401 });
    const pool = getPool();
    const userId = session.user.id;
    if (request.method === "GET") {
      const result = await pool.query(
        `SELECT ${columns} FROM daywise_task WHERE "userId" = $1 ORDER BY "createdAt" DESC LIMIT 1001`,
        [userId],
      );
      return Response.json(
        {
          tasks: result.rows.slice(0, 1000),
          truncated: result.rows.length > 1000,
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    if (!sameOrigin(request))
      return Response.json({ error: "ORIGIN_REJECTED" }, { status: 403 });
    const text = await request.text();
    if (text.length > 4096)
      return Response.json({ error: "BODY_TOO_LARGE" }, { status: 413 });
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(text);
    } catch {
      return Response.json({ error: "INVALID_REQUEST" }, { status: 400 });
    }
    if (!body || typeof body !== "object")
      return Response.json({ error: "INVALID_REQUEST" }, { status: 400 });
    if (request.method === "POST") {
      const input = taskInput(body);
      if (!input)
        return Response.json({ error: "INVALID_TASK" }, { status: 400 });
      const result = await pool.query(
        `INSERT INTO daywise_task (id, "userId", title, priority, "dueDate", completed) VALUES ($1,$2,$3,$4,$5,$6) RETURNING ${columns}`,
        [
          randomUUID(),
          userId,
          input.title,
          input.priority,
          input.dueDate,
          input.completed,
        ],
      );
      return Response.json({ task: result.rows[0] }, { status: 201 });
    }
    if (typeof body.id !== "string" || body.id.length > 100)
      return Response.json({ error: "INVALID_ID" }, { status: 400 });
    if (request.method === "DELETE") {
      const result = await pool.query(
        'DELETE FROM daywise_task WHERE id=$1 AND "userId"=$2 RETURNING id',
        [body.id, userId],
      );
      return Response.json(
        { deleted: result.rowCount === 1 },
        { status: result.rowCount ? 200 : 404 },
      );
    }
    const input = taskInput(body);
    if (!input)
      return Response.json({ error: "INVALID_TASK" }, { status: 400 });
    const result = await pool.query(
      `UPDATE daywise_task SET title=$1, priority=$2, "dueDate"=$3, completed=$4, "updatedAt"=now() WHERE id=$5 AND "userId"=$6 RETURNING ${columns}`,
      [
        input.title,
        input.priority,
        input.dueDate,
        input.completed,
        body.id,
        userId,
      ],
    );
    return Response.json(
      { task: result.rows[0] ?? null },
      { status: result.rowCount ? 200 : 404 },
    );
  } catch {
    return Response.json(
      { error: "TASK_SERVICE_UNAVAILABLE" },
      { status: 503 },
    );
  }
}
export { handler as GET, handler as POST, handler as PATCH, handler as DELETE };
