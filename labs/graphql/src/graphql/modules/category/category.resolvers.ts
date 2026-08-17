import type { Category } from "@dev-lab/db";
import { categoryService } from "./category.service.js";

export const categoryResolvers = {
  Query: {
    categories: async () => {
      return categoryService.findAll();
    },
  },

  Category: {
    posts: async (cat: Category) => {
      return categoryService.findCategoryPosts(cat.id);
    },
  },
};
