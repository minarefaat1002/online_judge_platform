function formatZodIssue(issue) {
  const field = issue.path.join(".") || "body";
  if (issue.message.startsWith(field)) {
    return issue.message;
  }
  return `${field}: ${issue.message}`;
}

function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const error = new Error(result.error.issues.map(formatZodIssue).join(", "));
      error.status = 400;
      return next(error);
    }

    req.body = result.data;
    return next();
  };
}

module.exports = { validateBody };
