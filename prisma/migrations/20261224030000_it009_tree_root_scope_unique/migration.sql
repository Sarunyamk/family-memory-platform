-- Tree roots are scoped by Family: two different Families may each store a
-- scopeKey = 'family' row, while group scope keys remain globally unique by id.
DROP INDEX "tree_root_scopeKey_key";

CREATE UNIQUE INDEX "tree_root_familyId_scopeKey_key" ON "tree_root"("familyId", "scopeKey");
