import type { ColumnType, Generated, Insertable, Selectable, Updateable } from "kysely";

export type UserTable = {
  id: Generated<number>;
  name: string;
  email: string;
  password_hash: string;
  role: "USER" | "ADMIN";
  created_at: ColumnType<Date, string | undefined, never>;
};

export type CategoryTable = {
  id: Generated<number>;
  name: string;
  slug: string;
};

export type PostTable = {
  id: Generated<number>;
  title: string;
  content: string;
  published: boolean;
  author_id: number;
  category_id: number | null;
  created_at: ColumnType<Date, string | undefined, never>;
};

export type PostgresDatabase = {
  users: UserTable;
  categories: CategoryTable;
  posts: PostTable;
};

export type User = Selectable<UserTable>;
export type NewUser = Insertable<UserTable>;
export type UserUpdate = Updateable<UserTable>;

export type Category = Selectable<CategoryTable>;
export type NewCategory = Insertable<CategoryTable>;

export type Post = Selectable<PostTable>;
export type NewPost = Insertable<PostTable>;
export type PostUpdate = Updateable<PostTable>;
