"use client";
import { deleteCourse } from "./actions";
export function DeleteCourse({ id, code }: { id: string; code: string }) {
  return <form action={deleteCourse} onSubmit={event => { if (!window.confirm(`Delete ${code}? This cannot be undone.`)) event.preventDefault(); }}><input type="hidden" name="id" value={id}/><button className="danger" type="submit">Delete course</button></form>;
}
