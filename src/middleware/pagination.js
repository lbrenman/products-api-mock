function pagination(req, res, next) {
  const defaultLimit = parseInt(process.env.DEFAULT_PAGE_SIZE) || 10;
  const maxLimit = parseInt(process.env.MAX_PAGE_SIZE) || 100;

  let page = parseInt(req.query.page) || 1;
  let limit = parseInt(req.query.limit) || defaultLimit;

  if (page < 1) page = 1;
  if (limit < 1) limit = 1;
  if (limit > maxLimit) limit = maxLimit;

  req.pagination = { page, limit, offset: (page - 1) * limit };
  next();
}

function buildPaginationMeta(total, page, limit) {
  const totalPages = Math.ceil(total / limit);
  return {
    total,
    page,
    limit,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}

module.exports = { pagination, buildPaginationMeta };
