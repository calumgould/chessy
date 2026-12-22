import { ESLintUtils } from '@typescript-eslint/utils'

const jsxSpacing = ESLintUtils.RuleCreator.withoutDocs({
  meta: {
    type: 'layout',
    schema: [],
    fixable: 'whitespace',
    messages: { separate: 'Add a blank line between JSX siblings.' },
  },
  create: (context) => ({
    JSXText: (node) => {
      if (node.parent.type !== 'JSXElement' && node.parent.type !== 'JSXFragment') {
        return
      }

      const { children } = node.parent

      if (children[0] === node || children.at(-1) === node) {
        return
      }

      const previous = children[children.indexOf(node) - 1]

      if (
        previous?.type === 'JSXExpressionContainer' &&
        previous.expression.type === 'JSXEmptyExpression'
      ) {
        return
      }

      const gap = context.sourceCode.getText(node)

      if (/^[\t ]*\r?\n[\t ]*$/.test(gap)) {
        context.report({
          node,
          messageId: 'separate',
          fix: (fixer) => fixer.insertTextBefore(node, gap.includes('\r\n') ? '\r\n' : '\n'),
        })
      }
    },
  }),
})

export default jsxSpacing
