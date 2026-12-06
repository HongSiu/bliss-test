import Link from "next/link";

export default function UserNotFound() {
  return (
    <section className="space-y-4">
      <h1 className="font-serif text-4xl">That id is not a user</h1>
      <p className="text-muted">User ids are positive integers, such as /user/1.</p>
      <Link href="/user" className="inline-block font-semibold text-teal">
        Back to directory
      </Link>
    </section>
  );
}
