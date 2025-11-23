import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { KeywordService } from './keyword.service';
import { KeywordController } from './keyword.controller';
import { Keyword } from './entities/keyword.entity';
import { Project } from '../../database/entities/project.entity';
import { KeywordDifficultyCalculator } from './keyword-difficulty.calculator';
import { SuggestionService } from './suggestion.service';
import { SeiXModule } from '../sei-x/sei-x.module';
import { SemanticKeywordService } from './semantic-keyword.service';

/**
 * Keyword Module
 * Provides keyword research and tracking functionality with AI-powered semantic analysis
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Keyword, Project]),
    SeiXModule, // Import SEI-X for semantic analysis
  ],
  controllers: [KeywordController],
  providers: [
    KeywordService,
    KeywordDifficultyCalculator,
    SuggestionService,
    SemanticKeywordService,
  ],
  exports: [
    KeywordService,
    KeywordDifficultyCalculator,
    SuggestionService,
    SemanticKeywordService,
  ],
})
export class KeywordModule {}
