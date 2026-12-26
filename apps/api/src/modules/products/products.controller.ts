import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/auth.decorators';
import { ProductQueryDto } from './dto/products.dto';
import { ProductsService } from './products.service';

@ApiTags('Products')
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Public()
  @Get()
  listProducts(@Query() query: ProductQueryDto) {
    return this.productsService.list(query, false);
  }

  @Public()
  @Get('search')
  searchProducts(@Query('q') q = '', @Query('limit') limit = '12') {
    return this.productsService.search(q, Number(limit) || 12);
  }

  @Public()
  @Get(':idOrSlug')
  getProduct(@Param('idOrSlug') idOrSlug: string) {
    return this.productsService.findByIdOrSlug(idOrSlug);
  }
}
