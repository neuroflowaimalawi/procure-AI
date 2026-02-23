'use client'

import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Deal } from '@/lib/types'

interface DealsListProps {
  deals: Deal[]
}

export function DealsList({ deals }: DealsListProps) {
  if (deals.length === 0) {
    return (
      <Card className="border-0 shadow-sm">
        <CardContent className="py-16 text-center">
          <div className="text-4xl mb-4">📋</div>
          <h3 className="text-lg font-semibold text-foreground mb-2">No deals yet</h3>
          <p className="text-muted-foreground mb-6">Create your first deal to get started</p>
          <Link href="/deals/new">
            <Button className="bg-primary hover:bg-primary/90 text-primary-foreground">
              Create New Deal
            </Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {deals.map((deal) => (
        <Link key={deal.id} href={`/deals/${deal.id}`}>
          <Card className="border-0 shadow-sm hover:shadow-md transition cursor-pointer">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-foreground mb-1">
                    {deal.name}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-3">
                    {deal.description}
                  </p>
                  
                  <div className="flex items-center gap-6 text-sm">
                    <div>
                      <span className="text-muted-foreground">Quotes: </span>
                      <span className="font-semibold text-foreground">
                        {deal.quotes.length}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Status: </span>
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary"></span>
                        {deal.status}
                      </span>
                    </div>
                    {deal.savings && (
                      <div>
                        <span className="text-muted-foreground">Savings: </span>
                        <span className="font-semibold text-foreground">
                          {deal.savings.savingsPercentage}%
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs text-muted-foreground mb-2">
                    {new Date(deal.createdAt).toLocaleDateString()}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => e.preventDefault()}
                    className="text-primary border-primary/30 hover:bg-primary/5"
                  >
                    View Deal
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  )
}
