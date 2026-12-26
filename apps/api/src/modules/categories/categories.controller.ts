import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/decorators/auth.decorators';
import { CategoriesService } from './categories.service';

@ApiTags('Categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Public()
  @Get()
  listCategories() {
    return this.categoriesService.listTree(false);
  }

  @Public()
  @Get(':slug')
  getCategory(@Param('slug') slug: string) {
    return this.categoriesService.findBySlug(slug);
  }
}
