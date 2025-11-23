/**
 * TypeScript DSL for RSQL (RESTful Service Query Language)
 * Provides type-safe query building and serialization to RSQL strings
 */

// ============================================================================
// Core Types
// ============================================================================

/**
 * RSQL comparison operators
 * FIQL notation with alternative syntax
 */
export type ComparisonOp =
  | '=='    // Equal to
  | '!='    // Not equal to
  | '<'     // Less than
  | '<='    // Less than or equal to
  | '>'     // Greater than
  | '>='    // Greater than or equal to
  | '=in='  // In array
  | '=out=' // Not in array
  | '=lt='  // Less than (FIQL)
  | '=le='  // Less than or equal (FIQL)
  | '=gt='  // Greater than (FIQL)
  | '=ge='; // Greater than or equal (FIQL)

/**
 * Extract valid field paths from a type
 * For now, supports top-level fields. Can be extended for nested paths.
 */
export type FieldPath<T> = keyof T & string;

/**
 * Determine the value type based on operator
 * Array operators (in/out) require array values, others single values
 */
export type ValueForOperator<T, K extends FieldPath<T>, Op extends ComparisonOp> =
  Op extends '=in=' | '=out='
    ? Array<T[K]>
    : T[K];

// ============================================================================
// AST Node Types
// ============================================================================

/**
 * Comparison node: field operator value
 * Example: name=="John", age>25, status=in=(active,pending)
 */
export interface Comparison<T, K extends FieldPath<T> = FieldPath<T>> {
  type: 'comparison';
  field: K;
  operator: ComparisonOp;
  value: T[K] | Array<T[K]>;
}

/**
 * Logical AND node: expr1 ; expr2 ; expr3
 * Higher precedence than OR
 */
export interface AndExpression<T> {
  type: 'and';
  expressions: Array<RsqlExpression<T>>;
}

/**
 * Logical OR node: expr1 , expr2 , expr3
 * Lower precedence than AND
 */
export interface OrExpression<T> {
  type: 'or';
  expressions: Array<RsqlExpression<T>>;
}

/**
 * RSQL expression AST
 */
export type RsqlExpression<T> =
  | Comparison<T>
  | AndExpression<T>
  | OrExpression<T>;

/**
 * Top-level RSQL query type
 */
export type Rsql<T> = RsqlExpression<T>;

// ============================================================================
// Builder Functions
// ============================================================================

/**
 * Create an equality comparison: field==value
 */
export function eq<T, K extends FieldPath<T>>(
  field: K,
  value: T[K]
): Comparison<T, K> {
  return { type: 'comparison', field, operator: '==', value };
}

/**
 * Create a not-equal comparison: field!=value
 */
export function neq<T, K extends FieldPath<T>>(
  field: K,
  value: T[K]
): Comparison<T, K> {
  return { type: 'comparison', field, operator: '!=', value };
}

/**
 * Create a less-than comparison: field<value
 */
export function lt<T, K extends FieldPath<T>>(
  field: K,
  value: T[K]
): Comparison<T, K> {
  return { type: 'comparison', field, operator: '<', value };
}

/**
 * Create a less-than-or-equal comparison: field<=value
 */
export function lte<T, K extends FieldPath<T>>(
  field: K,
  value: T[K]
): Comparison<T, K> {
  return { type: 'comparison', field, operator: '<=', value };
}

/**
 * Create a greater-than comparison: field>value
 */
export function gt<T, K extends FieldPath<T>>(
  field: K,
  value: T[K]
): Comparison<T, K> {
  return { type: 'comparison', field, operator: '>', value };
}

/**
 * Create a greater-than-or-equal comparison: field>=value
 */
export function gte<T, K extends FieldPath<T>>(
  field: K,
  value: T[K]
): Comparison<T, K> {
  return { type: 'comparison', field, operator: '>=', value };
}

/**
 * Create an in-array comparison: field=in=(val1,val2,val3)
 */
export function inArray<T, K extends FieldPath<T>>(
  field: K,
  values: Array<T[K]>
): Comparison<T, K> {
  return { type: 'comparison', field, operator: '=in=', value: values };
}

/**
 * Create a not-in-array comparison: field=out=(val1,val2,val3)
 */
export function notIn<T, K extends FieldPath<T>>(
  field: K,
  values: Array<T[K]>
): Comparison<T, K> {
  return { type: 'comparison', field, operator: '=out=', value: values };
}

/**
 * Create a logical AND expression: expr1 and expr2 and expr3
 * Serializes as: expr1;expr2;expr3
 */
export function and<T>(...expressions: Array<RsqlExpression<T>>): AndExpression<T> {
  return { type: 'and', expressions };
}

/**
 * Create a logical OR expression: expr1 or expr2 or expr3
 * Serializes as: expr1,expr2,expr3
 */
export function or<T>(...expressions: Array<RsqlExpression<T>>): OrExpression<T> {
  return { type: 'or', expressions };
}

// ============================================================================
// Query Builder Factory
// ============================================================================

/**
 * Type-safe query builder for a specific type T
 * Provides builder methods without needing to specify T repeatedly
 *
 * @example
 * const q = QueryOf<Person>();
 * const query = q.and(
 *   q.eq('name', 'John'),
 *   q.gt('age', 25)
 * );
 */
export interface QueryBuilder<T> {
  eq<K extends FieldPath<T>>(field: K, value: T[K]): Comparison<T, K>;
  neq<K extends FieldPath<T>>(field: K, value: T[K]): Comparison<T, K>;
  lt<K extends FieldPath<T>>(field: K, value: T[K]): Comparison<T, K>;
  lte<K extends FieldPath<T>>(field: K, value: T[K]): Comparison<T, K>;
  gt<K extends FieldPath<T>>(field: K, value: T[K]): Comparison<T, K>;
  gte<K extends FieldPath<T>>(field: K, value: T[K]): Comparison<T, K>;
  inArray<K extends FieldPath<T>>(field: K, values: Array<T[K]>): Comparison<T, K>;
  notIn<K extends FieldPath<T>>(field: K, values: Array<T[K]>): Comparison<T, K>;
  and(...expressions: Array<RsqlExpression<T>>): AndExpression<T>;
  or(...expressions: Array<RsqlExpression<T>>): OrExpression<T>;
}

/**
 * Create a type-safe query builder for type T
 * Eliminates need to specify T on every builder call
 *
 * @example
 * const q = QueryOf<Person>();
 * const query = q.eq('name', 'John'); // Type-safe field access
 */
export function QueryOf<T>(): QueryBuilder<T> {
  return {
    eq: <K extends FieldPath<T>>(field: K, value: T[K]) => eq<T, K>(field, value),
    neq: <K extends FieldPath<T>>(field: K, value: T[K]) => neq<T, K>(field, value),
    lt: <K extends FieldPath<T>>(field: K, value: T[K]) => lt<T, K>(field, value),
    lte: <K extends FieldPath<T>>(field: K, value: T[K]) => lte<T, K>(field, value),
    gt: <K extends FieldPath<T>>(field: K, value: T[K]) => gt<T, K>(field, value),
    gte: <K extends FieldPath<T>>(field: K, value: T[K]) => gte<T, K>(field, value),
    inArray: <K extends FieldPath<T>>(field: K, values: Array<T[K]>) => inArray<T, K>(field, values),
    notIn: <K extends FieldPath<T>>(field: K, values: Array<T[K]>) => notIn<T, K>(field, values),
    and: (...expressions: Array<RsqlExpression<T>>) => and<T>(...expressions),
    or: (...expressions: Array<RsqlExpression<T>>) => or<T>(...expressions),
  };
}

// ============================================================================
// Serialization
// ============================================================================

/**
 * Check if a string value needs to be quoted
 * Reserved chars: " ' ( ) ; , = ! ~ < >
 * Also quote backslashes for safety (they have special meaning in quoted strings)
 */
function needsQuotes(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  return /[\s"'();,=!~<>\\]/.test(val);
}

/**
 * Format a single value for RSQL
 * Handles quoting and escaping
 */
function formatValue(val: unknown): string {
  if (typeof val === 'string') {
    if (needsQuotes(val)) {
      // Escape backslashes and quotes
      const escaped = val.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      return `"${escaped}"`;
    }
    return val;
  }
  if (typeof val === 'number' || typeof val === 'boolean') {
    return String(val);
  }
  // For dates, convert to ISO string or timestamp
  if (val instanceof Date) {
    return String(val.getTime());
  }
  return String(val);
}

/**
 * Serialize an RSQL expression to string format
 * @param expr The expression to serialize
 * @param parent Optional parent expression type for precedence handling
 */
export function serialize<T>(expr: RsqlExpression<T>, parent?: 'and' | 'or'): string {
  switch (expr.type) {
    case 'and': {
      const serialized = expr.expressions.map(e => {
        const s = serialize(e, 'and');
        // Wrap OR expressions in parentheses due to precedence
        return e.type === 'or' ? `(${s})` : s;
      }).join(';');
      // Wrap AND in parentheses if it's inside an OR
      return parent === 'or' ? `(${serialized})` : serialized;
    }

    case 'or': {
      return expr.expressions.map(e => serialize(e, 'or')).join(',');
    }

    case 'comparison': {
      const { field, operator, value } = expr;

      if (Array.isArray(value)) {
        const formattedValues = value.map(formatValue).join(',');
        return `${field}${operator}(${formattedValues})`;
      }

      return `${field}${operator}${formatValue(value)}`;
    }
  }
}

// ============================================================================
// Example Usage
// ============================================================================

/**
 * Example type definition
 */
type Person = {
  id: string;
  name: string;
  age: number;
  dob: number;
  status: 'active' | 'inactive' | 'pending';
};

/**
 * Example queries demonstrating the DSL
 */

// Create a query builder for Person type
const q = QueryOf<Person>();

export const examples = {
  // Simple equality
  simple: q.eq('name', 'John Doe'),
  // name=="John Doe"

  // Logical AND
  andQuery: q.and(
    q.eq('name', 'John Doe'),
    q.gt('age', 25)
  ),
  // name=="John Doe";age>25

  // Logical OR
  orQuery: q.or(
    q.eq('name', 'John'),
    q.eq('name', 'Jane')
  ),
  // name==John,name==Jane

  // Complex: AND with IN operator
  complexAnd: q.and(
    q.inArray('status', ['active', 'pending']),
    q.gte('age', 18),
    q.lte('age', 65)
  ),
  // status=in=(active,pending);age>=18;age<=65

  // Mixed AND/OR with precedence
  mixed: q.or(
    q.and(
      q.eq('status', 'active'),
      q.gt('age', 30)
    ),
    q.eq('name', 'Admin')
  ),
  // status==active;age>30,name==Admin

  // Complex nested logic
  nested: q.and(
    q.inArray('status', ['active', 'pending']),
    q.or(
      q.eq('name', 'John'),
      q.gt('age', 50)
    ),
    q.gte('dob', 946684800000)
  ),
  // status=in=(active,pending);(name==John,age>50);dob>=946684800000
};

// ============================================================================
// Tests
// ============================================================================

if (import.meta.vitest) {
  const { describe, it, expect } = import.meta.vitest;

  describe('RSQL Component Composition', () => {

    // Low level syntax tests
    it('composes individual expressions from child components', () => {
      // Simulate child form components each returning their own expression
      const nameFilter: RsqlExpression<Person> = { type: 'comparison', field: 'name', operator: '==', value: 'John' }; // Field property is type-safe, checked against Person
      const ageFilter: RsqlExpression<Person> = { type: 'comparison', field: 'age', operator: '>', value: 25 }; // Field property is type-safe, checked against Person
      const statusFilter: RsqlExpression<Person> = { type: 'comparison', field: 'status', operator: '==', value: 'active' }; // Field property is type-safe, checked against Person

      // Parent component combines them
      const combinedQuery = q.and(nameFilter, ageFilter, statusFilter);

      expect(serialize(combinedQuery)).toBe('name==John;age>25;status==active');
    });

    // Higher level builder syntax tests
    const q = QueryOf<Person>();
    it('handles optional filters with conditional composition', () => {
      // Simulate filters that may or may not be present based on form state
      const filters: Array<RsqlExpression<Person>> = [];

      const nameQuery = 'John';
      if (nameQuery) {
        filters.push(q.eq('name', nameQuery));
      }

      const minAge = 18;
      if (minAge !== undefined) {
        filters.push(q.gte('age', minAge));
      }

      const maxAge = 65;
      if (maxAge !== undefined) {
        filters.push(q.lte('age', maxAge));
      }

      const finalQuery = filters.length > 0 ? q.and(...filters) : undefined;

      expect(finalQuery).toBeDefined();
      expect(serialize(finalQuery!)).toBe('name==John;age>=18;age<=65');
    });

    it('allows mixing builder and manual expression construction', () => {
      // Child component 1: Name or ID search
      const searchFilter: RsqlExpression<Person> = q.or(
        q.eq('name', 'John'),
        q.eq('id', '123')
      );

      // Child component 2: Age range
      const ageRangeFilter: RsqlExpression<Person> = q.and(
        q.gte('age', 25),
        q.lte('age', 50)
      );

      // Parent combines with additional filter
      const finalQuery = q.and(
        searchFilter,
        ageRangeFilter,
        q.eq('status', 'active')
      );

      expect(serialize(finalQuery)).toBe('(name==John,id==123);age>=25;age<=50;status==active');
    });

    it('supports dynamic OR composition from multiple components', () => {
      // Multiple filter groups that should be OR'd together
      const filterGroup1: RsqlExpression<Person> = q.and(
        q.eq('status', 'active'),
        q.gt('age', 30)
      );

      const filterGroup2: RsqlExpression<Person> = q.and(
        q.eq('status', 'pending'),
        q.lt('age', 25)
      );

      const filterGroup3: RsqlExpression<Person> = q.eq('name', 'Admin');

      // Parent combines all groups with OR
      const anyMatchQuery = q.or(filterGroup1, filterGroup2, filterGroup3);

      expect(serialize(anyMatchQuery)).toBe('(status==active;age>30),(status==pending;age<25),name==Admin');
    });

    it('demonstrates real-world React form pattern', () => {
      // Simulate a search form with multiple filter sections

      // Section 1: Text search (returns expression or undefined)
      const getTextSearchFilter = (searchTerm: string | undefined): RsqlExpression<Person> | undefined => {
        if (!searchTerm) return undefined;
        return q.eq('name', searchTerm);
      };

      // Section 2: Age range filter (returns expression or undefined)
      const getAgeRangeFilter = (min?: number, max?: number): RsqlExpression<Person> | undefined => {
        const conditions: Array<RsqlExpression<Person>> = [];
        if (min !== undefined) conditions.push(q.gte('age', min));
        if (max !== undefined) conditions.push(q.lte('age', max));
        return conditions.length > 0 ? q.and(...conditions) : undefined;
      };

      // Section 3: Status filter (returns expression or undefined)
      const getStatusFilter = (statuses: Array<Person['status']> | undefined): RsqlExpression<Person> | undefined => {
        if (!statuses || statuses.length === 0) return undefined;
        if (statuses.length === 1) return q.eq('status', statuses[0]!);
        return q.inArray('status', statuses);
      };

      // Simulate form state
      const formState = {
        search: 'John',
        minAge: 25,
        maxAge: 65,
        statuses: ['active', 'pending'] as const,
      };

      // Build filters from each section
      const allFilters: Array<RsqlExpression<Person>> = [
        getTextSearchFilter(formState.search),
        getAgeRangeFilter(formState.minAge, formState.maxAge),
        getStatusFilter([...formState.statuses]),
      ].filter((f): f is RsqlExpression<Person> => f !== undefined);

      // Combine all filters
      const query = allFilters.length > 0 ? q.and(...allFilters) : undefined;

      expect(query).toBeDefined();
      expect(serialize(query!)).toBe('name==John;age>=25;age<=65;status=in=(active,pending)');
    });

    it('allows building complex nested queries piece by piece', () => {
      // Build query in stages
      const baseFilter: RsqlExpression<Person> = q.eq('status', 'active');

      const extendedFilter: RsqlExpression<Person> = q.and(
        baseFilter,
        q.gte('age', 18)
      );

      const finalFilter: RsqlExpression<Person> = q.or(
        extendedFilter,
        q.eq('name', 'VIP')
      );

      expect(serialize(finalFilter)).toBe('(status==active;age>=18),name==VIP');
    });
  });

  describe('RSQL Serialization', () => {
    const q = QueryOf<Person>();

    describe('Comparison Operators', () => {
      it('serializes equality (==)', () => {
        const query = q.eq('name', 'John');
        expect(serialize(query)).toBe('name==John');
      });

      it('serializes not equal (!=)', () => {
        const query = q.neq('status', 'inactive');
        expect(serialize(query)).toBe('status!=inactive');
      });

      it('serializes less than (<)', () => {
        const query = q.lt('age', 30);
        expect(serialize(query)).toBe('age<30');
      });

      it('serializes less than or equal (<=)', () => {
        const query = q.lte('age', 30);
        expect(serialize(query)).toBe('age<=30');
      });

      it('serializes greater than (>)', () => {
        const query = q.gt('age', 18);
        expect(serialize(query)).toBe('age>18');
      });

      it('serializes greater than or equal (>=)', () => {
        const query = q.gte('dob', 946684800000);
        expect(serialize(query)).toBe('dob>=946684800000');
      });
    });

    describe('Array Operators', () => {
      it('serializes in operator (=in=)', () => {
        const query = q.inArray('status', ['active', 'pending']);
        expect(serialize(query)).toBe('status=in=(active,pending)');
      });

      it('serializes not in operator (=out=)', () => {
        const query = q.notIn('status', ['inactive']);
        expect(serialize(query)).toBe('status=out=(inactive)');
      });

      it('serializes in operator with numbers', () => {
        const query = q.inArray('age', [25, 30, 35]);
        expect(serialize(query)).toBe('age=in=(25,30,35)');
      });
    });

    describe('Logical Operators', () => {
      it('serializes AND with semicolon', () => {
        const query = q.and(
          q.eq('name', 'John'),
          q.gt('age', 25)
        );
        expect(serialize(query)).toBe('name==John;age>25');
      });

      it('serializes OR with comma', () => {
        const query = q.or(
          q.eq('name', 'John'),
          q.eq('name', 'Jane')
        );
        expect(serialize(query)).toBe('name==John,name==Jane');
      });

      it('serializes nested AND within OR with parentheses', () => {
        const query = q.or(
          q.and(
            q.eq('status', 'active'),
            q.gt('age', 30)
          ),
          q.eq('name', 'Admin')
        );
        expect(serialize(query)).toBe('(status==active;age>30),name==Admin');
      });

      it('serializes nested OR within AND with parentheses', () => {
        const query = q.and(
          q.inArray('status', ['active', 'pending']),
          q.or(
            q.eq('name', 'John'),
            q.gt('age', 50)
          )
        );
        expect(serialize(query)).toBe('status=in=(active,pending);(name==John,age>50)');
      });

      it('serializes multiple AND conditions', () => {
        const query = q.and(
          q.gte('age', 18),
          q.lte('age', 65),
          q.eq('status', 'active')
        );
        expect(serialize(query)).toBe('age>=18;age<=65;status==active');
      });

      it('serializes multiple OR conditions', () => {
        const query = q.or(
          q.eq('status', 'active'),
          q.eq('status', 'pending'),
          q.eq('status', 'inactive')
        );
        expect(serialize(query)).toBe('status==active,status==pending,status==inactive');
      });
    });

    describe('Value Quoting and Escaping', () => {
      it('quotes values with spaces', () => {
        const query = q.eq('name', 'John Doe');
        expect(serialize(query)).toBe('name=="John Doe"');
      });

      it('quotes values with reserved characters', () => {
        const query = q.eq('name', 'O\'Brien');
        expect(serialize(query)).toBe('name=="O\'Brien"');
      });

      it('escapes double quotes in values', () => {
        const query = q.eq('name', 'John "The Boss" Doe');
        expect(serialize(query)).toBe('name=="John \\"The Boss\\" Doe"');
      });

      it('escapes backslashes in values', () => {
        // Use String.raw to get actual backslashes
        const query = q.eq('name', String.raw`path\back\slash`);
        expect(serialize(query)).toBe(String.raw`name=="path\\back\\slash"`);
      });

      it('does not quote simple alphanumeric values', () => {
        const query = q.eq('name', 'John123');
        expect(serialize(query)).toBe('name==John123');
      });

      it('quotes values with parentheses', () => {
        const query = q.eq('name', 'John (Admin)');
        expect(serialize(query)).toBe('name=="John (Admin)"');
      });

      it('quotes values with semicolons', () => {
        const query = q.eq('name', 'last;first');
        expect(serialize(query)).toBe('name=="last;first"');
      });

      it('quotes values with commas', () => {
        const query = q.eq('name', 'Doe, John');
        expect(serialize(query)).toBe('name=="Doe, John"');
      });
    });

    describe('Complex Queries', () => {
      it('serializes complex nested query from examples', () => {
        const query = q.and(
          q.inArray('status', ['active', 'pending']),
          q.or(
            q.eq('name', 'John'),
            q.gt('age', 50)
          ),
          q.gte('dob', 946684800000)
        );
        expect(serialize(query)).toBe('status=in=(active,pending);(name==John,age>50);dob>=946684800000');
      });

      it('matches RSQL spec example: Kill Bill', () => {
        type Movie = { name: string; year: number };
        const mq = QueryOf<Movie>();
        const query = mq.and(
          mq.eq('name', 'Kill Bill'),
          mq.gt('year', 2003)
        );
        expect(serialize(query)).toBe('name=="Kill Bill";year>2003');
      });

      it('handles deeply nested logic', () => {
        const query = q.or(
          q.and(
            q.eq('status', 'active'),
            q.or(
              q.gt('age', 60),
              q.lt('age', 18)
            )
          ),
          q.eq('name', 'Exception')
        );
        expect(serialize(query)).toBe('(status==active;(age>60,age<18)),name==Exception');
      });
    });

    describe('Type Safety', () => {
      it('provides type-safe field names', () => {
        // This should compile
        const query = q.eq('name', 'John');
        expect(serialize(query)).toBe('name==John');

        // These would cause TypeScript errors (commented out):
        // q.eq('nonexistent', 'value'); // Error: 'nonexistent' not in Person
        // q.eq('age', 'string'); // Error: 'string' not assignable to number
      });

      it('enforces array types for in/out operators', () => {
        // This should compile
        const query = q.inArray('status', ['active', 'pending']);
        expect(serialize(query)).toBe('status=in=(active,pending)');

        // This would cause a TypeScript error (commented out):
        // q.inArray('status', 'active'); // Error: string not assignable to string[]
      });
    });

    describe('Edge Cases', () => {
      it('handles boolean values', () => {
        type User = { name: string; active: boolean };
        const uq = QueryOf<User>();
        const query = uq.eq('active', true);
        expect(serialize(query)).toBe('active==true');
      });

      it('handles empty arrays in in operator', () => {
        const query = q.inArray('status', []);
        expect(serialize(query)).toBe('status=in=()');
      });

      it('handles single value in array operator', () => {
        const query = q.inArray('status', ['active']);
        expect(serialize(query)).toBe('status=in=(active)');
      });

      it('handles zero as a value', () => {
        const query = q.eq('age', 0);
        expect(serialize(query)).toBe('age==0');
      });

      it('handles negative numbers', () => {
        const query = q.lt('age', -5);
        expect(serialize(query)).toBe('age<-5');
      });
    });
  });
}
