/**
 * Example: Retail Media Campaign Query Form
 *
 * This example demonstrates how to build a complex search form using
 * composable filter components that return RsqlExpression instances.
 *
 * Each child component handles a specific filter aspect and returns
 * an RsqlExpression that the parent combines into the final query.
 */

import React, { useState, useMemo } from 'react';
import { QueryOf, serialize } from './index.js';
import type { RsqlExpression } from './index.js';

// ============================================================================
// Domain Model
// ============================================================================

/**
 * Retail Media Campaign type
 */
type Campaign = {
  id: string;
  name: string;
  advertiser: string;
  campaignType: 'sponsored_product' | 'sponsored_brand' | 'display' | 'video';
  status: 'draft' | 'scheduled' | 'active' | 'paused' | 'completed';
  startDate: number;  // Unix timestamp
  endDate: number;    // Unix timestamp
  budget: number;
  spend: number;
  impressions: number;
  clicks: number;
};

const q = QueryOf<Campaign>();

// ============================================================================
// Filter Components
// ============================================================================

/**
 * Text search filter component
 * Searches across name and advertiser fields
 */
interface TextSearchFilterProps {
  searchTerm: string;
}

function useTextSearchFilter(
  props: TextSearchFilterProps
): RsqlExpression<Campaign> | undefined {
  const { searchTerm } = props;

  if (!searchTerm.trim()) return undefined;

  // Search in both name and advertiser fields (OR)
  return q.or(
    q.eq('name', searchTerm),
    q.eq('advertiser', searchTerm)
  );
}

/**
 * Date range filter component
 * Filters campaigns by start/end date range
 */
interface DateRangeFilterProps {
  startAfter?: number;   // Campaigns starting after this date
  startBefore?: number;  // Campaigns starting before this date
  endAfter?: number;     // Campaigns ending after this date
  endBefore?: number;    // Campaigns ending before this date
}

function useDateRangeFilter(
  props: DateRangeFilterProps
): RsqlExpression<Campaign> | undefined {
  const { startAfter, startBefore, endAfter, endBefore } = props;

  const conditions: Array<RsqlExpression<Campaign>> = [];

  if (startAfter !== undefined) {
    conditions.push(q.gte('startDate', startAfter));
  }
  if (startBefore !== undefined) {
    conditions.push(q.lte('startDate', startBefore));
  }
  if (endAfter !== undefined) {
    conditions.push(q.gte('endDate', endAfter));
  }
  if (endBefore !== undefined) {
    conditions.push(q.lte('endDate', endBefore));
  }

  return conditions.length > 0 ? q.and(...conditions) : undefined;
}

/**
 * Campaign type filter component
 * Multi-select filter for campaign types
 */
interface CampaignTypeFilterProps {
  selectedTypes: Array<Campaign['campaignType']>;
}

function useCampaignTypeFilter(
  props: CampaignTypeFilterProps
): RsqlExpression<Campaign> | undefined {
  const { selectedTypes } = props;

  if (selectedTypes.length === 0) return undefined;

  if (selectedTypes.length === 1) {
    return q.eq('campaignType', selectedTypes[0]!);
  }

  return q.inArray('campaignType', selectedTypes);
}

/**
 * Status filter component
 * Multi-select filter for campaign status
 */
interface StatusFilterProps {
  selectedStatuses: Array<Campaign['status']>;
  excludeStatuses?: Array<Campaign['status']>;
}

function useStatusFilter(
  props: StatusFilterProps
): RsqlExpression<Campaign> | undefined {
  const { selectedStatuses, excludeStatuses } = props;

  const conditions: Array<RsqlExpression<Campaign>> = [];

  if (selectedStatuses.length > 0) {
    if (selectedStatuses.length === 1) {
      conditions.push(q.eq('status', selectedStatuses[0]!));
    } else {
      conditions.push(q.inArray('status', selectedStatuses));
    }
  }

  if (excludeStatuses && excludeStatuses.length > 0) {
    conditions.push(q.notIn('status', excludeStatuses));
  }

  return conditions.length > 0 ? q.and(...conditions) : undefined;
}

/**
 * Budget range filter component
 */
interface BudgetRangeFilterProps {
  minBudget?: number;
  maxBudget?: number;
}

function useBudgetRangeFilter(
  props: BudgetRangeFilterProps
): RsqlExpression<Campaign> | undefined {
  const { minBudget, maxBudget } = props;

  const conditions: Array<RsqlExpression<Campaign>> = [];

  if (minBudget !== undefined) {
    conditions.push(q.gte('budget', minBudget));
  }
  if (maxBudget !== undefined) {
    conditions.push(q.lte('budget', maxBudget));
  }

  return conditions.length > 0 ? q.and(...conditions) : undefined;
}

/**
 * Performance metrics filter component
 * Filter by clicks, impressions, spend
 */
interface PerformanceFilterProps {
  minClicks?: number;
  minImpressions?: number;
  minSpend?: number;
  maxSpend?: number;
}

function usePerformanceFilter(
  props: PerformanceFilterProps
): RsqlExpression<Campaign> | undefined {
  const { minClicks, minImpressions, minSpend, maxSpend } = props;

  const conditions: Array<RsqlExpression<Campaign>> = [];

  if (minClicks !== undefined) {
    conditions.push(q.gte('clicks', minClicks));
  }
  if (minImpressions !== undefined) {
    conditions.push(q.gte('impressions', minImpressions));
  }
  if (minSpend !== undefined) {
    conditions.push(q.gte('spend', minSpend));
  }
  if (maxSpend !== undefined) {
    conditions.push(q.lte('spend', maxSpend));
  }

  return conditions.length > 0 ? q.and(...conditions) : undefined;
}

/**
 * Advanced filter: Active campaigns with budget remaining
 * Demonstrates complex business logic in a reusable component
 */
interface ActiveCampaignsFilterProps {
  enabled: boolean;
}

function useActiveCampaignsFilter(
  props: ActiveCampaignsFilterProps
): RsqlExpression<Campaign> | undefined {
  const { enabled } = props;

  if (!enabled) return undefined;

  const now = Date.now();

  // Active or scheduled, and not yet ended
  return q.and(
    q.inArray('status', ['active', 'scheduled']),
    q.gt('endDate', now)
  );
}

// ============================================================================
// Main Campaign Search Form
// ============================================================================

interface CampaignSearchFormProps {
  onSearch: (rsqlQuery: string) => void;
}

export function CampaignSearchForm({ onSearch }: CampaignSearchFormProps) {
  // Form state
  const [searchTerm, setSearchTerm] = useState('');
  const [campaignTypes, setCampaignTypes] = useState<Array<Campaign['campaignType']>>([]);
  const [statuses, setStatuses] = useState<Array<Campaign['status']>>([]);
  const [minBudget, setMinBudget] = useState<number | undefined>();
  const [maxBudget, setMaxBudget] = useState<number | undefined>();
  const [startAfter, setStartAfter] = useState<number | undefined>();
  const [endBefore, setEndBefore] = useState<number | undefined>();
  const [minClicks, setMinClicks] = useState<number | undefined>();
  const [onlyActiveCampaigns, setOnlyActiveCampaigns] = useState(false);

  // Build the complete query by combining all filter components
  const query = useMemo(() => {
    const filters: Array<RsqlExpression<Campaign>> = [
      useTextSearchFilter({ searchTerm }),
      useDateRangeFilter({
        ...(startAfter !== undefined && { startAfter }),
        ...(endBefore !== undefined && { endBefore }),
      }),
      useCampaignTypeFilter({ selectedTypes: campaignTypes }),
      useStatusFilter({ selectedStatuses: statuses }),
      useBudgetRangeFilter({
        ...(minBudget !== undefined && { minBudget }),
        ...(maxBudget !== undefined && { maxBudget }),
      }),
      usePerformanceFilter({
        ...(minClicks !== undefined && { minClicks }),
      }),
      useActiveCampaignsFilter({ enabled: onlyActiveCampaigns }),
    ].filter((f): f is RsqlExpression<Campaign> => f !== undefined);

    return filters.length > 0 ? q.and(...filters) : undefined;
  }, [
    searchTerm,
    campaignTypes,
    statuses,
    minBudget,
    maxBudget,
    startAfter,
    endBefore,
    minClicks,
    onlyActiveCampaigns,
  ]);

  // Serialize to RSQL string
  const rsqlQuery = useMemo(() => {
    return query ? serialize(query) : '';
  }, [query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rsqlQuery) {
      onSearch(rsqlQuery);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <h2>Campaign Search</h2>

      {/* Text Search */}
      <div>
        <label>
          Search:
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Campaign name or advertiser"
          />
        </label>
      </div>

      {/* Campaign Type Filter */}
      <div>
        <label>Campaign Types:</label>
        <label>
          <input
            type="checkbox"
            checked={campaignTypes.includes('sponsored_product')}
            onChange={(e) => {
              if (e.target.checked) {
                setCampaignTypes([...campaignTypes, 'sponsored_product']);
              } else {
                setCampaignTypes(campaignTypes.filter(t => t !== 'sponsored_product'));
              }
            }}
          />
          Sponsored Product
        </label>
        <label>
          <input
            type="checkbox"
            checked={campaignTypes.includes('sponsored_brand')}
            onChange={(e) => {
              if (e.target.checked) {
                setCampaignTypes([...campaignTypes, 'sponsored_brand']);
              } else {
                setCampaignTypes(campaignTypes.filter(t => t !== 'sponsored_brand'));
              }
            }}
          />
          Sponsored Brand
        </label>
        <label>
          <input
            type="checkbox"
            checked={campaignTypes.includes('display')}
            onChange={(e) => {
              if (e.target.checked) {
                setCampaignTypes([...campaignTypes, 'display']);
              } else {
                setCampaignTypes(campaignTypes.filter(t => t !== 'display'));
              }
            }}
          />
          Display
        </label>
        <label>
          <input
            type="checkbox"
            checked={campaignTypes.includes('video')}
            onChange={(e) => {
              if (e.target.checked) {
                setCampaignTypes([...campaignTypes, 'video']);
              } else {
                setCampaignTypes(campaignTypes.filter(t => t !== 'video'));
              }
            }}
          />
          Video
        </label>
      </div>

      {/* Status Filter */}
      <div>
        <label>Status:</label>
        {(['draft', 'scheduled', 'active', 'paused', 'completed'] as const).map(status => (
          <label key={status}>
            <input
              type="checkbox"
              checked={statuses.includes(status)}
              onChange={(e) => {
                if (e.target.checked) {
                  setStatuses([...statuses, status]);
                } else {
                  setStatuses(statuses.filter(s => s !== status));
                }
              }}
            />
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </label>
        ))}
      </div>

      {/* Budget Range */}
      <div>
        <label>
          Min Budget:
          <input
            type="number"
            value={minBudget ?? ''}
            onChange={(e) => setMinBudget(e.target.value ? Number(e.target.value) : undefined)}
            placeholder="0"
          />
        </label>
        <label>
          Max Budget:
          <input
            type="number"
            value={maxBudget ?? ''}
            onChange={(e) => setMaxBudget(e.target.value ? Number(e.target.value) : undefined)}
            placeholder="Unlimited"
          />
        </label>
      </div>

      {/* Date Range (using timestamps) */}
      <div>
        <label>
          Start After:
          <input
            type="number"
            value={startAfter ?? ''}
            onChange={(e) => setStartAfter(e.target.value ? Number(e.target.value) : undefined)}
            placeholder="Unix timestamp"
          />
        </label>
        <label>
          End Before:
          <input
            type="number"
            value={endBefore ?? ''}
            onChange={(e) => setEndBefore(e.target.value ? Number(e.target.value) : undefined)}
            placeholder="Unix timestamp"
          />
        </label>
      </div>

      {/* Performance Filter */}
      <div>
        <label>
          Min Clicks:
          <input
            type="number"
            value={minClicks ?? ''}
            onChange={(e) => setMinClicks(e.target.value ? Number(e.target.value) : undefined)}
            placeholder="0"
          />
        </label>
      </div>

      {/* Active Campaigns Toggle */}
      <div>
        <label>
          <input
            type="checkbox"
            checked={onlyActiveCampaigns}
            onChange={(e) => setOnlyActiveCampaigns(e.target.checked)}
          />
          Only active campaigns
        </label>
      </div>

      {/* Query Preview */}
      <div style={{ marginTop: '20px', padding: '10px', backgroundColor: '#f5f5f5', borderRadius: '4px' }}>
        <strong>Generated RSQL Query:</strong>
        <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
          {rsqlQuery || '(no filters applied)'}
        </pre>
      </div>

      <button type="submit" disabled={!rsqlQuery}>
        Search Campaigns
      </button>
    </form>
  );
}

// ============================================================================
// Alternative Pattern: Nested Filter Groups
// ============================================================================

/**
 * Example showing filter groups that can be OR'd or AND'd together
 * Useful for "match any of these groups" scenarios
 */
interface FilterGroup {
  name: string;
  filter: RsqlExpression<Campaign>;
}

export function AdvancedCampaignSearch() {
  const [filterGroups, setFilterGroups] = useState<FilterGroup[]>([]);
  const [combineMode, setCombineMode] = useState<'AND' | 'OR'>('AND');

  // Example: High-value active campaigns
  const highValueGroup: FilterGroup = {
    name: 'High Value Active',
    filter: q.and(
      q.eq('status', 'active'),
      q.gte('budget', 10000),
      q.gte('clicks', 1000)
    ),
  };

  // Example: Video campaigns with good performance
  const videoPerformanceGroup: FilterGroup = {
    name: 'Video Performance',
    filter: q.and(
      q.eq('campaignType', 'video'),
      q.gte('impressions', 50000)
    ),
  };

  // Example: Ending soon campaigns
  const endingSoonGroup: FilterGroup = {
    name: 'Ending Soon',
    filter: q.and(
      q.inArray('status', ['active', 'scheduled']),
      q.lt('endDate', Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
    ),
  };

  const buildQuery = () => {
    if (filterGroups.length === 0) return undefined;

    const expressions = filterGroups.map(g => g.filter);

    return combineMode === 'AND'
      ? q.and(...expressions)
      : q.or(...expressions);
  };

  const query = buildQuery();
  const rsqlQuery = query ? serialize(query) : '';

  return (
    <div>
      <h2>Advanced Campaign Search - Filter Groups</h2>

      <div>
        <h3>Available Filter Groups:</h3>
        <button onClick={() => setFilterGroups([...filterGroups, highValueGroup])}>
          + High Value Active
        </button>
        <button onClick={() => setFilterGroups([...filterGroups, videoPerformanceGroup])}>
          + Video Performance
        </button>
        <button onClick={() => setFilterGroups([...filterGroups, endingSoonGroup])}>
          + Ending Soon
        </button>
      </div>

      <div>
        <h3>Active Filter Groups:</h3>
        {filterGroups.map((group, idx) => (
          <div key={idx}>
            {group.name}
            <button onClick={() => setFilterGroups(filterGroups.filter((_, i) => i !== idx))}>
              Remove
            </button>
          </div>
        ))}
      </div>

      <div>
        <label>
          Combine Mode:
          <select value={combineMode} onChange={(e) => setCombineMode(e.target.value as 'AND' | 'OR')}>
            <option value="AND">Match ALL groups (AND)</option>
            <option value="OR">Match ANY group (OR)</option>
          </select>
        </label>
      </div>

      <div style={{ marginTop: '20px', padding: '10px', backgroundColor: '#f5f5f5', borderRadius: '4px' }}>
        <strong>Generated RSQL Query:</strong>
        <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
          {rsqlQuery || '(no filter groups selected)'}
        </pre>
      </div>
    </div>
  );
}

// ============================================================================
// Usage Example
// ============================================================================

export function App() {
  const handleSearch = (rsqlQuery: string) => {
    console.log('Executing search with RSQL:', rsqlQuery);

    // In a real app, you'd make an API call like:
    // fetch(`/api/campaigns?query=${encodeURIComponent(rsqlQuery)}`)
    //   .then(res => res.json())
    //   .then(campaigns => setCampaigns(campaigns));
  };

  return (
    <div>
      <CampaignSearchForm onSearch={handleSearch} />
      <hr />
      <AdvancedCampaignSearch />
    </div>
  );
}
