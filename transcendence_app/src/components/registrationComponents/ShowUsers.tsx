"use client";

import { useEffect, useState } from "react";

type User = {
  id: string;
  name: string;
  email: string;
  username: string;
};

export function ShowUsers() {
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    fetch("/api/users")
      .then((res) => res.json())
      .then((data) => setUsers(data));
  }, []);

  return (
    <div className="p-4">
      <pre className="text-sm bg-slate-100 p-4 rounded">
        {JSON.stringify(users, null, 2)}
      </pre>
    </div>
  );
}

