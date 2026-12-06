import * as ts from 'typescript';
import type { ImportRelationshipType, RawImportItem } from '../../types/file';

function getLine(sourceFile: ts.SourceFile, pos: number): number {
  return sourceFile.getLineAndCharacterOfPosition(pos).line + 1;
}

export function classifyImportRelationship(
  item: RawImportItem
): ImportRelationshipType {
  if (item.isDynamic) return 'dynamic-import';
  if (item.isTypeOnly) return 'type-import';
  return 'static-import';
}

export function extractRawImports(sourceFile: ts.SourceFile): RawImportItem[] {
  const items: RawImportItem[] = [];

  function visit(node: ts.Node): void {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const specifier = node.moduleSpecifier.text;
      const isTypeOnly = Boolean(node.importClause?.isTypeOnly);
      const importedSymbols: string[] = [];

      if (node.importClause) {
        if (node.importClause.name) {
          importedSymbols.push(node.importClause.name.text);
        }
        const bindings = node.importClause.namedBindings;
        if (bindings) {
          if (ts.isNamespaceImport(bindings)) {
            importedSymbols.push(`* as ${bindings.name.text}`);
          } else if (ts.isNamedImports(bindings)) {
            for (const element of bindings.elements) {
              if (!element.isTypeOnly) {
                importedSymbols.push(element.name.text);
              }
            }
          }
        }
      }

      items.push({
        sourceSpecifier: specifier,
        importedSymbols,
        isTypeOnly,
        isDynamic: false,
        line: getLine(sourceFile, node.getStart(sourceFile)),
      });
    } else if (
      ts.isExportDeclaration(node) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      const specifier = node.moduleSpecifier.text;
      const importedSymbols: string[] = [];
      if (node.exportClause && ts.isNamedExports(node.exportClause)) {
        for (const el of node.exportClause.elements) {
          importedSymbols.push(el.name.text);
        }
      } else {
        importedSymbols.push('*');
      }

      items.push({
        sourceSpecifier: specifier,
        importedSymbols,
        isTypeOnly: Boolean(node.isTypeOnly),
        isDynamic: false,
        line: getLine(sourceFile, node.getStart(sourceFile)),
      });
    } else if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments.length > 0
    ) {
      const firstArg = node.arguments[0];
      if (firstArg && ts.isStringLiteral(firstArg)) {
        items.push({
          sourceSpecifier: firstArg.text,
          importedSymbols: ['*'],
          isTypeOnly: false,
          isDynamic: true,
          line: getLine(sourceFile, node.getStart(sourceFile)),
        });
      }
    } else if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'require' &&
      node.arguments.length > 0
    ) {
      const firstArg = node.arguments[0];
      if (firstArg && ts.isStringLiteral(firstArg)) {
        items.push({
          sourceSpecifier: firstArg.text,
          importedSymbols: ['require'],
          isTypeOnly: false,
          isDynamic: false,
          line: getLine(sourceFile, node.getStart(sourceFile)),
        });
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return items;
}