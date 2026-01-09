/**
 * AlgoCanvas - Code Transpiler
 * 
 * Converts canvas elements to Python code.
 * This is the "Shape → Code" pipeline.
 */

import type { CanvasElement, VariableNode, ClassNode } from '@/types/canvas';

// =============================================================================
// TRANSPILER
// =============================================================================

/**
 * Transpile all canvas elements to Python code
 */
export function transpileToCode(elements: CanvasElement[]): string {
  const lines: string[] = [
    '# AlgoCanvas - Generated Python Code',
    '# This code is generated from the visual canvas',
    '',
  ];

  // Sort elements by Y position (top to bottom) for logical code order
  const sortedElements = [...elements].sort((a, b) => a.y - b.y);

  for (const element of sortedElements) {
    const code = transpileElement(element);
    if (code) {
      lines.push(code);
      lines.push(''); // Add spacing between elements
    }
  }

  return lines.join('\n');
}

/**
 * Transpile a single element based on its type
 */
function transpileElement(element: CanvasElement): string | null {
  switch (element.type) {
    case 'variable':
      return transpileVariableNode(element);
    case 'class':
      return transpileClassNode(element);
    case 'connector':
    case 'rectangle':
    case 'circle':
    case 'scope':
      // These don't generate code directly (yet)
      return null;
    default:
      // Exhaustive check
      const _exhaustive: never = element;
      return null;
  }
}

// =============================================================================
// VARIABLE NODE TRANSPILER
// =============================================================================

function transpileVariableNode(node: VariableNode): string {
  const { name, value, dataType } = node;
  
  // Format value based on data type
  let formattedValue: string;
  
  switch (dataType) {
    case 'string':
      // Escape quotes in strings
      formattedValue = `"${String(value).replace(/"/g, '\\"')}"`;
      break;
    case 'number':
      formattedValue = String(value);
      break;
    case 'boolean':
      formattedValue = value ? 'True' : 'False';
      break;
    case 'null':
      formattedValue = 'None';
      break;
    default:
      formattedValue = String(value);
  }
  
  return `${name} = ${formattedValue}`;
}

// =============================================================================
// CLASS NODE TRANSPILER
// =============================================================================

function transpileClassNode(node: ClassNode): string {
  const { name, properties, methods } = node;
  const lines: string[] = [];
  
  // Class definition
  lines.push(`class ${name}:`);
  
  // Generate __init__ method with properties
  if (properties.length > 0) {
    const initParams = properties
      .map(p => `${p.name}${p.defaultValue ? `=${p.defaultValue}` : '=None'}`)
      .join(', ');
    
    lines.push(`    def __init__(self, ${initParams}):`);
    
    for (const prop of properties) {
      const visibility = prop.visibility === 'private' ? '_' : '';
      lines.push(`        self.${visibility}${prop.name} = ${prop.name}`);
    }
    lines.push('');
  } else {
    // If no properties, still need __init__
    lines.push('    def __init__(self):');
    lines.push('        pass');
    lines.push('');
  }
  
  // Generate methods
  for (const method of methods) {
    const visibility = method.visibility === 'private' ? '_' : '';
    const params = method.parameters.length > 0 
      ? `self, ${method.parameters.join(', ')}`
      : 'self';
    
    lines.push(`    def ${visibility}${method.name}(${params}):`);
    
    // Generate stub body based on return type
    if (method.returnType === 'void' || method.returnType === 'None') {
      lines.push('        pass');
    } else {
      lines.push(`        # TODO: Implement ${method.name}`);
      lines.push(`        raise NotImplementedError()`);
    }
    lines.push('');
  }
  
  // If no methods, add pass
  if (methods.length === 0 && properties.length === 0) {
    lines.push('    pass');
  }
  
  return lines.join('\n');
}

// =============================================================================
// ELEMENT METADATA (For bidirectional sync)
// =============================================================================

export interface CodeLocation {
  elementId: string;
  startLine: number;
  endLine: number;
}

/**
 * Generate code with location mapping for bidirectional sync
 */
export function transpileWithLocations(elements: CanvasElement[]): {
  code: string;
  locations: CodeLocation[];
} {
  const locations: CodeLocation[] = [];
  const lines: string[] = [
    '# AlgoCanvas - Generated Python Code',
    '# This code is generated from the visual canvas',
    '',
  ];
  
  let currentLine = 4; // 1-indexed, after header comments
  
  const sortedElements = [...elements].sort((a, b) => a.y - b.y);
  
  for (const element of sortedElements) {
    const code = transpileElement(element);
    if (code) {
      const codeLines = code.split('\n');
      const startLine = currentLine;
      const endLine = currentLine + codeLines.length - 1;
      
      locations.push({
        elementId: element.id,
        startLine,
        endLine,
      });
      
      lines.push(code);
      lines.push(''); // Spacing
      currentLine = endLine + 2; // +1 for the blank line
    }
  }
  
  return {
    code: lines.join('\n'),
    locations,
  };
}
